// The 32, 64 and 128-bit stages: the mover and its victim as the era's figures on a
// bare board, with each action's effects built from primitives the way the era did
// them. PS1: flat-colored low-polygon shapes that flicker in steps. N64: soft
// additive sprites and rings. PS2: many glowing particles, point lights and bloom.
import {
  ACESFilmicToneMapping,
  AmbientLight,
  Color,
  DirectionalLight,
  Fog,
  HalfFloatType,
  HemisphereLight,
  PCFSoftShadowMap,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
} from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { Frame } from "@outofbook/legions/retro/action";
import { FxLayer } from "@outofbook/legions/retro/fx3d";
import { Puppet, type Space } from "@outofbook/legions/retro/puppet";
import { Kit, snapUniform, type Era3d } from "@outofbook/legions/retro/kit3d";
import { type Role } from "@outofbook/legions/retro/palettes";
import type { RetroKit } from "@outofbook/legions/retro/kit";

const DX = 1.12;
const DZ = 1.3;
const W = 720;
const H = 440;
/** Figures face their way of travel, turned a little to the camera. */
const YAW = Math.PI / 2 - 0.45;
const world = (x: number, y: number, lift = 0) => new Vector3((x - 2.5) * DX, lift * DX, (y - 1.5) * DZ);
const space: Space = { world, unit: DX };

export class Stage3d {
  readonly canvas: HTMLCanvasElement;
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private cam = new PerspectiveCamera(30, W / H, 0.1, 60);
  private composer: EffectComposer | null = null;
  private movers = new Map<Role, Puppet>();
  private victim: Puppet;
  private fx: FxLayer;
  constructor(
    readonly era: Era3d,
    private kit: RetroKit,
  ) {
    const hi = era === "ps2";
    this.renderer = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(1);
    this.renderer.localClippingEnabled = true;
    this.renderer.setSize(W, H, false);
    this.canvas = this.renderer.domElement;
    snapUniform.value.set(W / 2, H / 2);
    const scene = this.scene;
    scene.background = new Color(era === "ps1" ? "#080a14" : era === "n64" ? "#7fc4ff" : "#0b1022");
    if (era === "n64") scene.fog = new Fog(0xbfe6ff, 10, 22);
    if (hi) scene.fog = new Fog(0x0b1022, 11, 22);
    if (era === "ps1") {
      scene.add(new AmbientLight(0xffffff, 1.9));
      const d = new DirectionalLight(0xfff4e0, 1.1);
      d.position.set(-3, 6, 4);
      scene.add(d);
    } else if (era === "n64") {
      scene.add(new HemisphereLight(0xffffff, 0x9a8ab8, 2.6));
      const d = new DirectionalLight(0xfff0dd, 1.4);
      d.position.set(-3, 6, 4);
      scene.add(d);
    } else {
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = PCFSoftShadowMap;
      this.renderer.toneMapping = ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 0.85;
      scene.environment = new PMREMGenerator(this.renderer).fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environmentIntensity = 0.35;
      scene.add(new HemisphereLight(0x9aa8ff, 0x3a2a50, 0.5));
      const d = new DirectionalLight(0xfff0dd, 2.0);
      d.position.set(-3.5, 7, 4);
      d.castShadow = true;
      d.shadow.mapSize.set(2048, 2048);
      Object.assign(d.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 20 });
      d.shadow.bias = -0.0004;
      scene.add(d);
    }
    // the bare board
    const BK = new Kit(era, kit.pal.w, "w");
    scene.add(BK.g);
    for (let r = 0; r < 4; r++)
      for (let i = 0; i < 6; i++) BK.box(DX, 0.12, DZ, BK.m(kit.pal.w[(i + r) % 2 ? "floor" : "floor2"], { tex: "granite", rough: 0.22 }), (i - 2.5) * DX, -0.06, (r - 1.5) * DZ).castShadow = false;
    const frame = BK.m("#5a4a3a", { tex: "bark", metal: hi, rough: 0.4, rep: [4, 1] });
    for (const [x, z, sx, sz] of [
      [0, -(DZ * 2 + 0.2), DX * 6 + 0.8, 0.4],
      [0, DZ * 2 + 0.2, DX * 6 + 0.8, 0.4],
      [-(DX * 3 + 0.2), 0, 0.4, DZ * 4],
      [DX * 3 + 0.2, 0, 0.4, DZ * 4],
    ])
      BK.box(sx, 0.2, sz, frame, x, -0.08, z).castShadow = false;
    if (hi) BK.box(60, 0.1, 60, BK.m("#10142a", { rough: 0.9 }), 0, -0.2, 0).castShadow = false;

    (["k", "q", "b", "n", "r", "p"] as Role[]).forEach((r) => {
      const g = kit.figure3d(era, r, "w");
      g.root.visible = false;
      scene.add(g.root);
      this.movers.set(r, new Puppet(g, space));
    });
    const v = kit.figure3d(era, "p", "b");
    scene.add(v.root);
    this.victim = new Puppet(v, space);
    this.fx = new FxLayer(era, scene, space);

    this.cam.position.set(0, 6.4, 7.0);
    this.cam.lookAt(0, 0.3, 0.2);
    if (hi) {
      this.composer = new EffectComposer(this.renderer, new WebGLRenderTarget(W, H, { type: HalfFloatType, samples: 4 }));
      this.composer.setSize(W, H);
      this.composer.addPass(new RenderPass(scene, this.cam));
      this.composer.addPass(new UnrealBloomPass(new Vector2(W, H), 0.2, 0.5, 0.95));
      this.composer.addPass(new OutputPass());
    }
  }
  render(fr: Frame, role: Role, tm: number) {
    for (const p of this.movers.values()) p.root.visible = false;
    const m = this.movers.get(role)!;
    m.apply(fr.mover, tm, fr.mover.face * YAW);
    this.victim.root.visible = !!fr.victim;
    if (fr.victim) this.victim.apply(fr.victim, tm, fr.victim.face * YAW);
    this.fx.update(fr.fx, tm);
    if (this.composer) this.composer.render();
    else this.renderer.render(this.scene, this.cam);
  }
}

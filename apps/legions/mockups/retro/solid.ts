// A 3D board of the Stormcourt set (king, queen, bishop, knight, rook, pawn; the
// dark side behind, the light side in front) for one console era, or for the
// game's own figures as the reference. Drawn the way an emulator shows the
// console upscaled: a smooth picture, with the era in the models and textures
// (PS1 unfiltered textures and flat shading, N64 filtered and rounder, PS2 lit
// with image-based light, shadows and bloom).
import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  AmbientLight,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DirectionalLight,
  Fog,
  HalfFloatType,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  PCFSoftShadowMap,
  PerspectiveCamera,
  PMREMGenerator,
  PlaneGeometry,
  PointLight,
  Points,
  PointsMaterial,
  Scene,
  Vector2,
  WebGLRenderer,
  WebGLRenderTarget,
  type Object3D,
} from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { Kit, snapUniform, type Era3d } from "@outofbook/legions/retro/kit3d";
import { PAL, ROLES, type Role, type Side } from "@outofbook/legions/retro/palettes";

export type Mode = Era3d | "orig";
/** Something that can stand on the board and move: its root, and a per-frame update. */
export interface Piece {
  root: Object3D;
  update?: (ms: number) => void;
}
export type Source = (role: Role, side: Side) => Piece;

const FPS: Record<Mode, number> = { ps1: 15, n64: 20, ps2: 30, orig: 30 };
const SIZE: [number, number] = [1000, 300];
const DX = 1.12;
const DZ = 1.3;

const dotTexture = (inner: number, outer: number) => {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  gr.addColorStop(0, `rgba(0,0,0,${inner})`);
  gr.addColorStop(1, `rgba(0,0,0,${outer})`);
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  return new CanvasTexture(c);
};
const moteTexture = () => {
  const c = document.createElement("canvas");
  c.width = c.height = 32;
  const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, "rgba(255,255,255,1)");
  gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, 32, 32);
  return new CanvasTexture(c);
};

/** The colors of the board the figures stand on (the tribe being shown). */
export const board: { pal: Record<string, string> } = { pal: PAL.storm.w };

export function mount3d(mode: Mode, host: HTMLElement, source: Source, ready?: Promise<void>) {
  const era: Era3d = mode === "orig" ? "ps2" : mode;
  const hi = era === "ps2";
  const [w, h] = SIZE;
  const renderer = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(w, h, false);
  if (hi) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFSoftShadowMap;
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = mode === "orig" ? 0.8 : 0.85;
  }
  snapUniform.value.set(w / 2, h / 2);
  const view = document.createElement("canvas");
  view.width = w;
  view.height = h;
  host.appendChild(view);
  const ctx = view.getContext("2d")!;

  const scene = new Scene();
  scene.background = new Color(era === "ps1" ? "#080a14" : era === "n64" ? "#7fc4ff" : "#0b1022");
  if (era === "n64") {
    const c = document.createElement("canvas");
    c.width = 4;
    c.height = 128;
    const g = c.getContext("2d")!;
    const gr = g.createLinearGradient(0, 0, 0, 128);
    gr.addColorStop(0, "#3a86e8");
    gr.addColorStop(1, "#bfe6ff");
    g.fillStyle = gr;
    g.fillRect(0, 0, 4, 128);
    scene.background = new CanvasTexture(c);
    scene.fog = new Fog(0xbfe6ff, 10, 22);
  }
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
    scene.environment = new PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.35;
    scene.add(new HemisphereLight(0x9aa8ff, 0x3a2a50, 0.5));
    const d = new DirectionalLight(0xfff0dd, 2.0);
    d.position.set(-3.5, 7, 4);
    d.castShadow = true;
    d.shadow.mapSize.set(2048, 2048);
    Object.assign(d.shadow.camera, { left: -9, right: 9, top: 4, bottom: -4, near: 1, far: 22 });
    d.shadow.bias = -0.0004;
    d.shadow.radius = 4;
    scene.add(d);
    const rim = new DirectionalLight(0x8aa0ff, 1.4);
    rim.position.set(3, 3, -5);
    scene.add(rim);
    for (const [c, x, z] of [
      [0x5a9aff, -2.6, -0.6],
      [0xff8a5a, 2.6, 0.8],
    ] as const) {
      const p = new PointLight(c, 6, 6);
      p.position.set(x * 2, 1.7, z);
      scene.add(p);
    }
  }

  // the armies in file: the light side on the left facing right, the dark side on the right facing left
  const COLS = 12;
  const bx = (i: number) => (i - (COLS - 1) / 2) * DX;
  const BK = new Kit(era, board.pal, "w");
  scene.add(BK.g);
  for (let i = 0; i < COLS; i++) BK.box(DX, 0.12, DZ, BK.m(board.pal[i % 2 ? "floor" : "floor2"], { tex: "granite", rough: 0.22 }), bx(i), -0.06, 0).castShadow = false;
  const frame = BK.m("#5a4a3a", { tex: "bark", metal: hi, rough: 0.4, rep: [4, 1] });
  for (const [x, z, sx, sz] of [
    [0, -(DZ / 2 + 0.2), DX * COLS + 0.8, 0.4],
    [0, DZ / 2 + 0.2, DX * COLS + 0.8, 0.4],
    [-(DX * COLS * 0.5 + 0.2), 0, 0.4, DZ],
    [DX * COLS * 0.5 + 0.2, 0, 0.4, DZ],
  ])
    BK.box(sx, 0.2, sz, frame, x, -0.08, z).castShadow = false;
  if (hi) BK.box(60, 0.1, 60, BK.m("#10142a", { rough: 0.9 }), 0, -0.2, 0).castShadow = false;

  const pieces: Piece[] = [];
  const blob = !hi ? new MeshBasicMaterial({ map: dotTexture(0.65, 0), transparent: true, depthWrite: false }) : null;
  const caption = document.createElement("div");
  caption.className = "legend";
  host.after(caption);
  const countTris = (o: Object3D) => {
    let t = 0;
    o.traverse((c) => {
      const m = c as Mesh;
      if (m.isMesh) t += m.geometry.index ? m.geometry.index.count / 3 : m.geometry.getAttribute("position").count / 3;
    });
    return t;
  };
  const build = () => {
    const per: Record<string, number> = {};
    const order: [Role, Side][] = [...ROLES.map((r) => [r, "w"] as [Role, Side]), ...[...ROLES].reverse().map((r) => [r, "b"] as [Role, Side])];
    order.forEach(([role, side], i) => {
      const piece = source(role, side);
      piece.root.position.set(bx(i), 0, 0);
      piece.root.rotation.y = side === "w" ? Math.PI / 2 - 0.45 : -Math.PI / 2 + 0.45;
      scene.add(piece.root);
      pieces.push(piece);
      per[role] = (per[role] ?? 0) + countTris(piece.root) / 2;
      if (blob) {
        const s = new Mesh(new PlaneGeometry(0.95, 0.95), blob);
        s.rotation.x = -Math.PI / 2;
        s.position.set(bx(i), 0.012, 0);
        scene.add(s);
      }
    });
    const names: Record<string, string> = { k: "king", q: "queen", b: "bishop", n: "knight", r: "rook", p: "pawn" };
    caption.textContent =
      "Triangles: " +
      ROLES.map((r) => `${names[r]} ${Math.round(per[r]).toLocaleString()}`).join(", ") +
      `; average ${Math.round(Object.values(per).reduce((x, y) => x + y, 0) / 6).toLocaleString()}.`;
  };
  if (ready)
    void ready.then(() => {
      build();
      requestAnimationFrame((t) => draw(t));
    });
  else build();

  let moteGeo: BufferGeometry | null = null;
  if (hi) {
    const n = 120;
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      pos.set([(Math.random() - 0.5) * 7.4, Math.random() * 2.2, (Math.random() - 0.5) * 3.2], i * 3);
      const c = new Color(i % 3 ? 0x7ab8ff : 0xffb070);
      col.set([c.r, c.g, c.b], i * 3);
    }
    moteGeo = new BufferGeometry();
    moteGeo.setAttribute("position", new BufferAttribute(pos, 3));
    moteGeo.setAttribute("color", new BufferAttribute(col, 3));
    scene.add(new Points(moteGeo, new PointsMaterial({ size: 0.07, map: moteTexture(), vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false, opacity: 0.9 })));
  }

  const cam = new PerspectiveCamera(32, w / h, 0.1, 60);
  cam.position.set(0, 3.6, 8.6);
  cam.lookAt(0, 0.55, 0);

  let composer: EffectComposer | null = null;
  if (hi) {
    composer = new EffectComposer(renderer, new WebGLRenderTarget(w, h, { type: HalfFloatType, samples: 4 }));
    composer.setSize(w, h);
    composer.addPass(new RenderPass(scene, cam));
    composer.addPass(new UnrealBloomPass(new Vector2(w, h), mode === "orig" ? 0.15 : 0.18, 0.5, 0.97));
    composer.addPass(new OutputPass());
  }

  let prev = 0;
  const draw = (time: number) => {
    const t = time / 1000;
    const dt = prev ? Math.min(100, time - prev) : 16;
    prev = time;
    pieces.forEach((p, i) => {
      p.update?.(dt);
      if (mode === "orig") return;
      p.root.rotation.y += Math.sin(t * 0.9 + i * 0.9) * 0.002;
    });
    if (moteGeo) {
      const a = moteGeo.getAttribute("position") as BufferAttribute;
      for (let i = 0; i < a.count; i++) {
        a.setY(i, (a.getY(i) + 0.0025 + Math.sin(t + i) * 0.0008) % 2.2);
        a.setX(i, a.getX(i) + Math.sin(t * 0.6 + i * 1.7) * 0.0012);
      }
      a.needsUpdate = true;
    }
    if (composer) composer.render();
    else renderer.render(scene, cam);
    ctx.drawImage(renderer.domElement, 0, 0);
  };

  let last = -1e9;
  let visible = true;
  new IntersectionObserver((e) => (visible = e[0].isIntersecting)).observe(host);
  const tick = (time: number) => {
    requestAnimationFrame(tick);
    if (!visible || document.hidden || time - last < 1000 / FPS[mode]) return;
    last = time;
    draw(time);
  };
  draw(0);
  requestAnimationFrame(tick);
}

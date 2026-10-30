// The Stormcourt in the console eras: Chess Legions' retro skins. The same court
// (king, queen, bishop, knight, rook and pawn) drawn as an 8-bit, 16-bit, 32-bit,
// 64-bit or 128-bit game would, each with its own animation, effects and look.
// 8 and 16-bit pieces are pixel sprites on upright cards that turn to the camera;
// 32, 64 and 128-bit pieces are painted, rigged 3D figures. Every move and take is
// the choreography in action.ts (a pure function of time), laid on the actual
// squares and acted out frame by frame: the mover walks, casts or strikes, the
// victim reels and goes down under the effect, the winner flourishes.
import {
  CanvasTexture,
  Color,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NearestFilter,
  PlaneGeometry,
  Quaternion,
  SRGBColorSpace,
  Vector2,
  Vector3,
  type Camera,
  type Intersection,
  type PerspectiveCamera,
  type Material,
  type Scene,
} from "three";
import { squareAt } from "../board";
import { lerpAngle } from "../actor";
import { lean } from "../epoch";
import { Fig, type Role, type Side } from "../figures";
import { tween } from "../fx";
import type { SoundName } from "../sound";
import type { Stage, Tribe, TribeMove } from "../tribe";
import { action, frame as actionFrame, type Actor, type Frame, type Fx, type Kind } from "./action";
import { cellOf, drawCell, frameOf, PIXEL } from "./cards";
import { fxBack, fxFront, type Pane } from "./fx2d";
import { FxLayer } from "./fx3d";
import { snapUniform, type Era3d } from "./kit3d";
import { Puppet, type Space } from "./puppet";
import { storm3d, type Figure3d } from "./storm3d";
import type { PixelEra } from "./sprites";

/** The console eras, by the bits of the machine they recall. */
export type RetroEra = 8 | 16 | 32 | 64 | 128;
export const RETRO_ERAS: readonly RetroEra[] = [8, 16, 32, 64, 128];
export const isRetroEra = (v: unknown): v is RetroEra => (RETRO_ERAS as readonly unknown[]).includes(v);

const ERA3D: Record<32 | 64 | 128, Era3d> = { 32: "ps1", 64: "n64", 128: "ps2" };
const UP = new Vector3(0, 1, 0);
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const ease = (v: number) => v * v * (3 - 2 * v);
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const REST_YAW: Record<Side, number> = { w: Math.PI, b: 0 };

/** The board in the choreography's terms: x across (a file), y down (a row, 0 at black's edge), squares apart. */
const space: Space = { world: (x, y, lift = 0) => new Vector3(x - 3.5, lift, y - 3.5), unit: 1 };
const boardOf = (p: Vector3) => new Vector2(p.x + 3.5, p.z + 3.5);

/** How big a 3D figure stands against a square (the mockup's squares were wider than the game's). */
const FIT = 0.9;
/** The height of a figure's card, in squares, and the world pixels of each era's sprite. */
const CARD_HEIGHT: Record<PixelEra, number> = { 8: 1.05, 16: 1.35 };

// ---------------------------------------------------------------- figures

/** A 32, 64 or 128-bit figure: a painted, rigged model that idles on its square and is posed by the action while it acts. */
class Piece3d extends Fig {
  readonly model: Figure3d;
  acting = false;
  private tm = Math.random() * 5;
  constructor(role: Role, side: Side, era: Era3d) {
    super(role, side, 1.4 * FIT);
    this.model = storm3d(era, role, side);
    this.body.add(this.model.root);
    this.root.scale.setScalar(FIT);
    const seen = new Set<Material>();
    this.model.root.traverse((o) => {
      const m = (o as Mesh).material as Material | Material[] | undefined;
      for (const x of m ? (Array.isArray(m) ? m : [m]) : []) seen.add(x);
    });
    this.mats = [...seen];
    this.model.pose("idle", this.tm, 0);
  }
  override update(ms: number) {
    super.update(ms);
    this.tm += ms / 1000;
    if (!this.acting) this.model.pose("idle", this.tm, 0);
  }
}

const shadowBlob = (() => {
  let t: CanvasTexture | null = null;
  return () => {
    if (!t) {
      const c = document.createElement("canvas");
      c.width = c.height = 64;
      const g = c.getContext("2d")!;
      const r = g.createRadialGradient(32, 32, 2, 32, 32, 31);
      r.addColorStop(0, "rgba(10,5,30,.7)");
      r.addColorStop(1, "rgba(10,5,30,0)");
      g.fillStyle = r;
      g.fillRect(0, 0, 64, 64);
      t = new CanvasTexture(c);
    }
    return t;
  };
})();

/** Gives a card's material the depth of a point on the ground, brought toward the camera by near: a card stands up the screen and so reaches back over the square behind it, where a taller figure there would otherwise cut off its head. Drawn this way a card is in front of everything behind its foot and behind everything in front of it, as a 2D game draws its sprites. */
function footDepth(m: Material, near: number, foot: { value: Vector3 }) {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uFoot = foot;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform vec3 uFoot;").replace(
      "#include <project_vertex>",
      `#include <project_vertex>
      vec4 footView = viewMatrix * vec4(uFoot, 1.0);
      footView.z += ${near.toFixed(3)};
      vec4 footClip = projectionMatrix * footView;
      gl_Position.z = footClip.z / footClip.w * gl_Position.w;`,
    );
  };
  m.customProgramCacheKey = () => `retro-foot-${near}`;
}

/** Turns a card to the camera about the vertical (unless its figure is knocked over), then leans it back. */
function faceCamera(card: Mesh) {
  const q = new Quaternion();
  const pq = new Quaternion();
  card.onBeforeRender = (_r, _s, camera: Camera) => {
    card.parent!.getWorldQuaternion(pq);
    if (UP.clone().applyQuaternion(pq).y < 0.95) return;
    // Parallel to the screen, as sprites in a 2D game are, not turned to the camera's position.
    const back = new Vector3(0, 0, 1).applyQuaternion(camera.quaternion);
    q.setFromAxisAngle(UP, Math.atan2(back.x, back.z));
    card.quaternion.copy(pq.invert()).multiply(q);
    card.rotateX(-lean.tilt);
    card.updateMatrixWorld(true);
  };
}

/** An 8 or 16-bit figure: a pixel sprite on an upright card that always turns to the camera. */
class PieceCard extends Fig {
  readonly cell: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private tex: CanvasTexture;
  private card: Mesh;
  acting = false;
  private tm = Math.random() * 5;
  private shown = "";
  private foot = { value: new Vector3() };
  /** The facing the sprite is drawn with: -1 mirrored, to face left on the screen. */
  face: number;
  constructor(
    role: Role,
    side: Side,
    readonly era: PixelEra,
  ) {
    super(role, side, CARD_HEIGHT[era]);
    this.face = side === "w" ? 1 : -1;
    const g = cellOf(era);
    this.cell = document.createElement("canvas");
    this.cell.width = g.w;
    this.cell.height = g.h;
    this.ctx = this.cell.getContext("2d")!;
    this.tex = new CanvasTexture(this.cell);
    this.tex.magFilter = this.tex.minFilter = NearestFilter;
    this.tex.colorSpace = SRGBColorSpace;
    this.tex.generateMipmaps = false;
    // Matte, and only faintly self-lit, so bright light and glow never wash the pixels out.
    const mat = new MeshStandardMaterial({
      map: this.tex,
      alphaTest: 0.4,
      roughness: 1,
      metalness: 0,
      color: new Color(0.86, 0.86, 0.86),
      envMapIntensity: 0.25,
      emissive: new Color(0xffffff),
      emissiveMap: this.tex,
      emissiveIntensity: 0.12,
      side: DoubleSide,
    });
    footDepth(mat, 0.08, this.foot);
    // The card turns about its foot (the floor line in the cell), as a sprite does.
    const card = (this.card = new Mesh(new PlaneGeometry(1, 1).translate(0, 0.5 - (g.h - g.floor) / g.h, 0), mat));
    // Only the drawn pixels can be tapped: a card's empty corners must not take a tap meant for the square or piece behind it.
    card.raycast = (caster, out) => {
      const hits: Intersection[] = [];
      Mesh.prototype.raycast.call(card, caster, hits);
      for (const hit of hits) {
        if (!hit.uv) continue;
        const x = Math.min(g.w - 1, Math.floor(hit.uv.x * g.w));
        const y = Math.min(g.h - 1, Math.floor((1 - hit.uv.y) * g.h));
        if (this.ctx.getImageData(x, y, 1, 1).data[3] > 100) out.push(hit);
      }
    };
    const blob = new Mesh(new PlaneGeometry(0.95, 0.55).rotateX(-Math.PI / 2), new MeshBasicMaterial({ map: shadowBlob(), transparent: true, depthWrite: false }));
    blob.position.y = 0.01;
    this.body.add(blob, card);
    faceCamera(card);
    const base = card.onBeforeRender;
    card.onBeforeRender = (r, s, c, ...rest) => {
      // The card's size follows the view's (a flat view draws them larger).
      const k = (CARD_HEIGHT[this.era] / PIXEL[this.era].size) * lean.size;
      card.scale.set(g.w * k, g.h * k, 1);
      this.root.getWorldPosition(this.foot.value);
      (base as (...a: unknown[]) => void)(r, s, c, ...rest);
    };
    this.mats = [mat];
    this.idle();
  }
  /** Draws the cell for the actor at tm. */
  show(a: Actor, tm: number) {
    drawCell(this.era, this.ctx, this.role, this.side, { ...a, face: this.face }, tm);
    this.tex.needsUpdate = true;
    this.shown = "";
  }
  private idle() {
    const a = { anim: "idle", ap: 0 } as const;
    const key = `${frameOf(this.era, this.role, a, this.tm)}${this.face}`;
    if (key === this.shown) return;
    this.shown = key;
    drawCell(this.era, this.ctx, this.role, this.side, rest(0, 0, this.face), this.tm);
    this.tex.needsUpdate = true;
  }
  override update(ms: number) {
    super.update(ms);
    this.tm += ms / 1000;
    if (!this.acting) this.idle();
  }
  /** Back to standing on the square. */
  settle() {
    this.acting = false;
    this.shown = "";
    this.idle();
  }
}

const rest = (x: number, y: number, face = 1): Actor => ({ x, y, lift: 0, tilt: 0, face, shake: 0, mode: "normal", p: 0, anim: "idle", ap: 0, sc: 1 });

// ---------------------------------------------------------------- effects

/** The 3D effects, one layer for each scene. */
const layers = new WeakMap<Scene, FxLayer>();
function layer3d(stage: Stage, era: Era3d) {
  let l = layers.get(stage.scene);
  if (!l) {
    l = new FxLayer(era, stage.scene, space);
    layers.set(stage.scene, l);
  }
  return l;
}

/** The camera's way across the screen, for facing sprites, and how a height squares tall looks against a square across. */
class View {
  readonly right: Vector3;
  /** The cosine of the camera's pitch: a height of one square shows this much of a square's width. */
  readonly rise: number;
  constructor(readonly camera: Camera) {
    this.right = new Vector3().setFromMatrixColumn(camera.matrixWorld, 0).setY(0).normalize();
    const dir = new Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    this.rise = Math.cos(Math.atan2(-dir.y, Math.hypot(dir.x, dir.z)));
  }
}

/**
 * A layer of effects drawn over the whole picture in the era's pixels: a canvas as big as the
 * view at a square's size of T pixels, laid over the screen. Effects are drawn where the camera
 * sees their squares. A layer behind the pieces takes the depth of a point on the board (a
 * portal's far half, a pit), so pieces on and in front of that square stand in front of it.
 */
class FxScreen {
  readonly canvas = document.createElement("canvas");
  private ctx = this.canvas.getContext("2d")!;
  private tex = new CanvasTexture(this.canvas);
  readonly mesh: Mesh;
  private foot = { value: new Vector3() };
  private view!: View;
  constructor(
    private era: PixelEra,
    behind: boolean,
  ) {
    this.tex.magFilter = this.tex.minFilter = NearestFilter;
    this.tex.colorSpace = SRGBColorSpace;
    this.tex.generateMipmaps = false;
    const mat = new MeshBasicMaterial({ map: this.tex, transparent: true, toneMapped: false, depthWrite: false, depthTest: behind });
    if (behind) footDepth(mat, -0.1, this.foot);
    this.mesh = new Mesh(new PlaneGeometry(1, 1), mat);
    this.mesh.renderOrder = behind ? 4 : 6;
    this.mesh.visible = false;
    this.mesh.frustumCulled = false;
    // Always exactly over the camera's view, a little way in front of it.
    this.mesh.onBeforeRender = (_r, _s, camera) => {
      const pc = camera as PerspectiveCamera;
      const h = 2 * Math.tan((pc.fov * Math.PI) / 360) * 0.5;
      this.mesh.quaternion.copy(camera.quaternion);
      this.mesh.position.set(0, 0, -0.5).applyQuaternion(camera.quaternion).add(camera.position);
      this.mesh.scale.set(h * pc.aspect, h, 1);
      this.mesh.updateMatrixWorld(true);
    };
  }
  /** Sizes the canvas to the view as seen from the board's middle, a square being T pixels there. */
  fit(view: View) {
    const T = PIXEL[this.era].tile;
    this.view = view;
    const cam = view.camera as PerspectiveCamera;
    const d = cam.position.length();
    const h = Math.round(2 * d * Math.tan((cam.fov * Math.PI) / 360) * T);
    const w = Math.round(h * cam.aspect);
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
  }
  /** Where the foot of board square (x, y) is on the canvas. */
  private at(x: number, y: number) {
    const p = space.world(x, y).project(this.view.camera);
    return [Math.round((p.x * 0.5 + 0.5) * this.canvas.width), Math.round((1 - (p.y * 0.5 + 0.5)) * this.canvas.height)] as const;
  }
  /** Sets the board point that stands for this layer's depth. */
  anchor(x: number, y: number) {
    this.foot.value.copy(space.world(x, y));
  }
  /** A pane for the era's effect painters. Heights are drawn as the camera sees them, a square tall being rise squares wide. */
  pane(): Pane {
    return {
      ctx: this.ctx,
      era: this.era,
      T: PIXEL[this.era].tile,
      w: this.canvas.width,
      h: this.canvas.height,
      top: 0,
      glare: false,
      center: (x, y) => this.at(x, y),
    };
  }
  clear() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }
  flush(on: boolean) {
    this.mesh.visible = on;
    if (on) this.tex.needsUpdate = true;
  }
}

// ---------------------------------------------------------------- handles

/** One figure being acted: shows a frame of the action on it. */
interface Handle {
  show(a: Actor, tm: number, dir: Vector2, turn: number): void;
  /** Standing on a square, whole, as the scene expects it. */
  finish(to: Vector3): void;
}

/** A 3D figure (the era's own, or another tribe's) placed and moded by a puppet. */
function handle3d(f: Fig, side: Side, mine: Piece3d | null): Handle {
  const puppet = new Puppet(mine?.model ?? { root: f.root, pose: () => {} }, space, f.root, mine ? FIT : 1);
  if (mine) mine.acting = true;
  return {
    show(a, tm, dir, turn) {
      const yaw = lerpAngle(REST_YAW[side], Math.atan2(dir.x, dir.y), turn);
      puppet.apply(a, tm, yaw);
    },
    finish(to) {
      puppet.apply(rest(to.x + 3.5, to.z + 3.5), 0, REST_YAW[side]);
      f.root.position.copy(to);
      f.root.rotation.set(0, REST_YAW[side], 0);
      f.root.visible = true;
      f.root.scale.setScalar(mine ? FIT : 1);
      if (mine) mine.acting = false;
    },
  };
}

/** A card figure: redrawn for each frame, mirrored to face its way on the screen. */
function handleCard(c: PieceCard, view: View, side: Side): Handle {
  c.acting = true;
  const restFace = side === "w" ? 1 : -1;
  return {
    show(a, tm, dir, turn) {
      const across = dir.x * view.right.x + dir.y * view.right.z;
      if (turn > 0.5 && Math.abs(across) > 0.25) c.face = across < 0 ? -1 : 1;
      else if (turn <= 0.5) c.face = restFace;
      const w = space.world(a.x, a.y, 0);
      c.root.position.set(w.x + a.shake, 0, w.z);
      c.root.visible = a.mode !== "hidden";
      c.show(a, tm);
    },
    finish(to) {
      c.root.position.copy(to);
      c.root.visible = true;
      c.face = restFace;
      c.settle();
    },
  };
}

// ---------------------------------------------------------------- the acting

/** When each kind of action makes which sound, in seconds into it. */
const CUES: Record<Role, Record<Kind, [number, SoundName, number?][]>> = {
  k: {
    move: [[0.25, "whoosh"]],
    take: [
      [0.85, "charge"],
      [1.0, "hum"],
      [2.0, "whoosh"],
    ],
  },
  q: {
    move: [[0.2, "whoosh"]],
    take: [
      [0.25, "fire"],
      [0.9, "death1"],
      [1.9, "whoosh"],
    ],
  },
  b: {
    move: [
      [0.1, "charge"],
      [0.34, "thunder"],
      [0.5, "zap"],
    ],
    take: [
      [0.0, "charge"],
      [0.55, "thunder"],
      [0.62, "death2"],
      [1.25, "zap"],
      [1.5, "zap"],
    ],
  },
  n: {
    move: [
      [0.2, "gallop"],
      [0.9, "land"],
      [1.6, "land"],
    ],
    take: [
      [0.2, "gallop"],
      [0.9, "land"],
      [1.55, "neigh"],
      [1.95, "slash"],
      [2.1, "death1"],
    ],
  },
  r: {
    move: [
      [0.1, "grind"],
      [0.5, "rubble"],
      [1.1, "stone1"],
      [1.7, "slam"],
    ],
    take: [
      [0.15, "portal"],
      [0.9, "portal"],
      [1.95, "slam"],
      [1.95, "death2"],
    ],
  },
  p: {
    move: [
      [0.2, "step1"],
      [0.5, "step2"],
      [0.8, "step3"],
    ],
    take: [
      [0.2, "step1"],
      [0.9, "swing"],
      [1.25, "slash"],
      [1.3, "death1"],
    ],
  },
};
/** Where a camera shake lands on a take, in seconds. */
const SHAKES: Partial<Record<Role, number>> = { r: 1.95, b: 0.6, n: 2.1 };

const cx = (re: number, im: number) => ({ re, im });

/** Lays the choreography (in its own squares) on the actual squares: the same shape, turned and scaled to run from `from` to `to`. */
function onBoard(a: ReturnType<typeof action>, from: Vector2, to: Vector2) {
  const dl = cx(a.to[0] - a.from[0], a.to[1] - a.from[1]);
  const da = cx(to.x - from.x, to.y - from.y);
  const n = dl.re * dl.re + dl.im * dl.im;
  const z = cx((da.re * dl.re + da.im * dl.im) / n, (da.im * dl.re - da.re * dl.im) / n);
  const map = (x: number, y: number) => {
    const rx = x - a.from[0];
    const ry = y - a.from[1];
    return [from.x + z.re * rx - z.im * ry, from.y + z.im * rx + z.re * ry] as const;
  };
  return map;
}

async function perform(stage: Stage, era: RetroEra, mover: Fig, to: string, victim: Fig | undefined, kind: Kind) {
  const a = action(mover.role, kind);
  const from = boardOf(mover.root.position);
  const dest = boardOf(squareAt(to));
  const map = onBoard(a, from, dest);
  const heading = dest.clone().sub(from).normalize();
  const flat = era >= 32;
  const view = new View(stage.camera);

  // The figures acting, each through a handle for its era.
  const myHandle = (f: Fig): Handle => {
    if (flat ? f instanceof Piece3d : f instanceof PieceCard) return flat ? handle3d(f, f.side, f as Piece3d) : handleCard(f as PieceCard, view, f.side);
    // Another tribe's figure: moved and moded like a 3D one, whatever the era.
    return handle3d(f, f.side, null);
  };
  const hm = myHandle(mover);
  const hv = victim ? myHandle(victim) : null;

  // Effects.
  let l3: FxLayer | null = null;
  let front: FxScreen | null = null;
  const backs: FxScreen[] = [];
  if (flat) l3 = layer3d(stage, ERA3D[era as 32 | 64 | 128]);
  else {
    front = new FxScreen(era as PixelEra, false);
    front.fit(view);
    stage.scene.add(front.mesh);
  }
  const cues = [...CUES[mover.role][kind]];
  const shakeAt = kind === "take" ? SHAKES[mover.role] : undefined;
  let shook = false;

  const place = (fr: Actor): Actor => {
    const [x, y] = map(fr.x, fr.y);
    return { ...fr, x, y };
  };
  const placeFx = (f: Fx): Fx => {
    const [x, y] = map(f.x, f.y);
    const [x2, y2] = f.x2 !== undefined && f.y2 !== undefined ? map(f.x2, f.y2) : [undefined, undefined];
    return { ...f, x, y, x2, y2 };
  };
  const fadeIn = (tm: number) => ease(seg(tm, 0, 0.28));
  const fadeOut = (tm: number) => 1 - ease(seg(tm, a.dur - 0.35, a.dur));

  await tween(
    stage.clock,
    a.dur * 1000,
    (u) => {
      const tm = u * a.dur;
      const fr: Frame = actionFrame(a, tm);
      const turn = Math.min(fadeIn(tm), fadeOut(tm));
      hm.show(place(fr.mover), tm, heading, turn);
      if (fr.victim && hv) hv.show(place(fr.victim), tm, heading.clone().negate(), ease(seg(tm, 0, 0.4)));
      else if (!fr.victim && victim) victim.root.visible = false;
      const fx = fr.fx.map(placeFx).map((f) => (flat || f.lift === undefined ? f : { ...f, lift: f.lift * view.rise }));
      if (l3) l3.update(fx, tm);
      if (front) drawFx2d(front, backs, stage, view, era as PixelEra, fx, tm);
      while (cues.length && tm >= cues[0][0]) {
        const [, name, gain] = cues.shift()!;
        stage.sound.play(name, { gain: gain ?? 0.5 });
      }
      if (shakeAt !== undefined && !shook && tm >= shakeAt) {
        shook = true;
        stage.shake = 260;
      }
    },
    (u) => u,
  );

  // Done: everything back to standing on its square; the victim gone.
  hm.finish(squareAt(to));
  if (victim) victim.root.removeFromParent();
  l3?.update([], 0);
  front?.mesh.removeFromParent();
  for (const b of backs) b.mesh.removeFromParent();
}

/** Draws this frame's effects for the 8 and 16-bit eras: the far half of portals and the pit behind the pieces, the rest over them. */
function drawFx2d(front: FxScreen, backs: FxScreen[], stage: Stage, view: View, era: PixelEra, fx: Fx[], tm: number) {
  front.clear();
  const fpane = front.pane();
  const behind = fx.filter((f) => f.kind === "portal" || f.kind === "pit");
  while (backs.length < behind.length) {
    const b = new FxScreen(era, true);
    b.fit(view);
    stage.scene.add(b.mesh);
    backs.push(b);
  }
  backs.forEach((b, i) => {
    const f = behind[i];
    if (!f) return b.flush(false);
    b.anchor(f.x, f.y);
    b.clear();
    fxBack(b.pane(), f, tm);
    b.flush(true);
  });
  for (const f of fx) fxFront(fpane, f, tm);
  front.flush(true);
}

// ---------------------------------------------------------------- the tribe

const tribes = new Map<RetroEra, Tribe>();

/** The Stormcourt in one console era (one tribe for each, so a scene can tell it has changed). */
export function stormRetro(era: RetroEra): Tribe {
  let t = tribes.get(era);
  if (!t) tribes.set(era, (t = make(era)));
  return t;
}

function make(era: RetroEra): Tribe {
  const flat = era >= 32;
  return {
    id: "stormcourt",
    name: "The Stormcourt",
    figure: (role, side) => {
      if (flat) {
        // The PlayStation's wobble: vertices snap to a coarse grid.
        snapUniform.value.set(220, 130);
        return new Piece3d(role, side, ERA3D[era as 32 | 64 | 128]);
      }
      return new PieceCard(role, side, era as PixelEra);
    },
    play: async (stage, { mover, to, victim, castle, promotion }: TribeMove) => {
      if (castle) await perform(stage, era, castle.rook, castle.to, undefined, "move");
      await perform(stage, era, mover, to, victim, victim ? "take" : "move");
      if (promotion) {
        stage.sound.play("order", { rate: 1.5 });
        stage.fx.burst(squareAt(to).setY(0.6), mover.side === "w" ? 0x7fe3ff : 0xc07bff, 30, { glow: true, speed: 1.5, up: 2.5, gravity: 1 });
      }
    },
  };
}

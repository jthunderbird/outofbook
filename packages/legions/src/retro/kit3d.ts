// Shared 3D kit for the 32, 64 and 128-bit eras. One set of builders whose polygon
// count, textures, shading and materials change with the console:
//   ps1  low polygon, Gouraud with baked vertex shading, 64px unfiltered textures
//   n64  rounder, bilinear 64px textures, vertex shading, chunky cartoon features
//   ps2  dense smooth solids, 256px textures with normal maps, image-based light
import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  LinearFilter,
  Material,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshPhysicalMaterial,
  NearestFilter,
  PlaneGeometry,
  Quaternion,
  RepeatWrapping,
  SphereGeometry,
  SRGBColorSpace,
  Sprite,
  SpriteMaterial,
  TorusGeometry,
  Vector2,
  Vector3,
  type Texture,
} from "three";
import type { Pal, Side } from "./palettes";

import { paintKind, type Era3d, type Kind } from "./paint";
export type { Era3d, Kind };

/** Radial segments, ring subdivision and texture size by console. */
const SEG: Record<Era3d, number> = { ps1: 6, n64: 8, ps2: 12 };
const HEADSEG: Record<Era3d, number> = { ps1: 8, n64: 10, ps2: 18 };
const PAINT: Record<Era3d, number> = { ps1: 32, n64: 64, ps2: 256 };
const SUB: Record<Era3d, number> = { ps1: 0, n64: 0, ps2: 0 };
const TEX: Record<Era3d, number> = { ps1: 64, n64: 64, ps2: 256 };

export type FaceKind = "human" | "vamp" | "treant" | "wolf";
/** A painted head texture (2:1, front of the face at u = 0.25) in the console's manner. */
function faceTexture(era: Era3d, kind: FaceKind, pal: Pal): Texture {
  const H = TEX[era] === 256 ? 256 : 64;
  const W = H * 2;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  const base = kind === "treant" ? pal.bark : kind === "wolf" ? pal.fur : pal.skin;
  const shade = kind === "treant" ? pal.bark2 : kind === "wolf" ? pal.fur2 : pal.skin;
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, base);
  gr.addColorStop(1, shade);
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);
  if (kind === "treant" || kind === "wolf") {
    const s = paintKind(kind === "treant" ? "bark" : "fur", base, era).image as HTMLCanvasElement;
    g.globalAlpha = 0.75;
    g.drawImage(s, 0, 0, W, H);
    g.globalAlpha = 1;
  }
  const cx = W * 0.25;
  const ey = H * 0.5;
  const sp = W * 0.042;
  const u = H / 64; // 1 at 64px, 4 at 256px
  const ink = "#14101c";
  const eyeCol = kind === "human" ? "#2a4a7a" : kind === "vamp" ? pal.eyes : kind === "wolf" ? pal.eyes : pal.glow;
  if (era === "ps2") {
    // brows, almond eyes with a gloss, nose shadow, lips
    g.fillStyle = kind === "human" ? "rgba(240,236,230,0.9)" : "rgba(20,10,10,0.7)";
    for (const s of [-1, 1]) {
      g.save();
      g.translate(cx + s * sp, ey);
      g.rotate(s * (kind === "wolf" ? 0.5 : kind === "vamp" ? 0.3 : 0.08));
      g.fillRect(-7 * u, -9 * u, 14 * u, 2.2 * u);
      g.restore();
      g.fillStyle = kind === "treant" ? pal.glow : "#f4f0ec";
      g.beginPath();
      g.ellipse(cx + s * sp, ey, 5.5 * u, 2.7 * u, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = eyeCol;
      g.beginPath();
      g.arc(cx + s * sp, ey, 2.3 * u, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = ink;
      g.beginPath();
      g.arc(cx + s * sp, ey, 1.1 * u, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#fff";
      g.fillRect(cx + s * sp - 1.6 * u, ey - 1.6 * u, 0.9 * u, 0.9 * u);
      g.fillStyle = "rgba(10,6,12,0.65)";
      g.fillRect(cx + s * sp - 5.5 * u, ey - 2.9 * u, 11 * u, 0.9 * u);
      g.fillStyle = "rgba(240,236,230,0.9)";
    }
    g.fillStyle = "rgba(60,30,30,0.28)";
    g.fillRect(cx - 1.2 * u, ey + 2.5 * u, 2.4 * u, 6 * u);
    g.fillStyle = kind === "vamp" ? "#7a1424" : kind === "treant" ? ink : "#b0554f";
    g.beginPath();
    g.ellipse(cx, ey + 13 * u, kind === "treant" ? 5 * u : 4.2 * u, kind === "treant" ? 3 * u : 1.3 * u, 0, 0, Math.PI * 2);
    g.fill();
    if (kind === "vamp") {
      g.fillStyle = "#fff";
      for (const s of [-1, 1]) g.fillRect(cx + s * 2 * u - 0.5 * u, ey + 13.5 * u, 1.1 * u, 3 * u);
    }
    g.fillStyle = "rgba(220,120,110,0.18)";
    for (const s of [-1, 1]) g.fillRect(cx + s * sp * 1.6 - 3 * u, ey + 6 * u, 6 * u, 4 * u);
  } else if (era === "n64") {
    // Mario 64: big tall eyes with blue irises, a black pupil and highlight, thick brows, a small mouth
    for (const s of [-1, 1]) {
      const x = cx + s * sp * 0.8;
      g.fillStyle = "#ffffff";
      g.beginPath();
      g.ellipse(x, ey, 4.6 * u, 7 * u, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = kind === "human" ? "#3a78e8" : kind === "wolf" || kind === "vamp" ? pal.eyes : pal.glow;
      g.beginPath();
      g.ellipse(x, ey + 0.5 * u, 3.2 * u, 5 * u, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = ink;
      g.beginPath();
      g.ellipse(x, ey + 0.5 * u, 1.5 * u, 3 * u, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#ffffff";
      g.fillRect(x - 2.2 * u, ey - 3 * u, 1.8 * u, 2 * u);
      g.fillStyle = ink;
      g.save();
      g.translate(x, ey - 9 * u);
      g.rotate(s * (kind === "wolf" || kind === "vamp" ? 0.35 : 0.1));
      g.fillRect(-5 * u, -1.2 * u, 10 * u, 2.6 * u);
      g.restore();
    }
    g.fillStyle = kind === "vamp" ? "#7a1424" : ink;
    g.fillRect(cx - 4 * u, ey + 14 * u, 8 * u, 1.6 * u);
    g.fillRect(cx - 5 * u, ey + 13 * u, 1.6 * u, 1.6 * u);
    g.fillRect(cx + 3.4 * u, ey + 13 * u, 1.6 * u, 1.6 * u);
    if (kind === "vamp") {
      g.fillStyle = "#fff";
      g.fillRect(cx - 3 * u, ey + 15.4 * u, 2 * u, 3 * u);
      g.fillRect(cx + 1 * u, ey + 15.4 * u, 2 * u, 3 * u);
    }
  } else {
    // PS1 (FF7 field models): a small painted face: brows, white-and-iris eyes, a nose shadow, a mouth
    const lit = kind === "treant" || kind === "wolf" || kind === "vamp";
    const iris = kind === "human" ? "#3a5a9a" : kind === "treant" ? pal.glow : pal.eyes;
    g.fillStyle = kind === "human" ? "#5a4a3a" : ink;
    for (const s of [-1, 1]) {
      const x = Math.round(cx + s * 7);
      g.fillRect(x - 4, ey - 7 + (s > 0 ? 0 : 1), 8, 2);
      if (!lit) {
        g.fillStyle = "#f0f0f0";
        g.fillRect(x - 3, ey - 3, 6, 4);
      }
      g.fillStyle = iris;
      g.fillRect(x - 1 + (s > 0 ? 0 : -1), ey - 3, 3, 4);
      g.fillStyle = ink;
      g.fillRect(x + (s > 0 ? 0 : -1), ey - 2, 1, 2);
      g.fillStyle = kind === "human" ? "#5a4a3a" : ink;
    }
    g.fillStyle = "rgba(90,50,40,0.35)";
    g.fillRect(Math.round(cx) - 1, ey + 3, 2, 4);
    g.fillStyle = kind === "vamp" ? "#7a1424" : ink;
    g.fillRect(Math.round(cx - 4), ey + 11, 8, 1);
    if (kind === "vamp") {
      g.fillStyle = "#fff";
      g.fillRect(Math.round(cx - 3), ey + 12, 1, 2);
      g.fillRect(Math.round(cx + 2), ey + 12, 1, 2);
    }
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  if (era === "ps1") {
    t.magFilter = t.minFilter = NearestFilter;
    t.generateMipmaps = false;
  } else if (era === "n64") {
    t.magFilter = t.minFilter = LinearFilter;
    t.generateMipmaps = false;
  }
  return t;
}

export type PaintName = "robe" | "cloak" | "barding";
const paintCache = new Map<string, Texture>();
/** Painted clothing: trim, hems and patterns drawn at the console's texture size. */
function paintTexture(name: PaintName, pal: Pal, era: Era3d): Texture {
  const key = name + JSON.stringify(pal) + era;
  const hit = paintCache.get(key);
  if (hit) return hit;
  const S = PAINT[era];
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d")!;
  const px = S / 64;
  if (name === "robe") {
    const gr = g.createLinearGradient(0, 0, 0, S);
    gr.addColorStop(0, pal.robe);
    gr.addColorStop(1, pal.robe2);
    g.fillStyle = gr;
    g.fillRect(0, 0, S, S);
    g.fillStyle = pal.gold;
    for (const x of [0.25, 0.75]) g.fillRect(S * x - 2 * px, 0, 4 * px, S);
    g.fillRect(0, S * 0.9, S, S * 0.1);
    g.fillRect(0, S * 0.16, S, 2 * px);
    g.fillStyle = pal.glow;
    g.beginPath();
    g.moveTo(0, S * 0.94);
    for (let x = 0; x <= S; x += 4 * px) g.lineTo(x, S * (0.94 + (Math.floor(x / (4 * px)) % 2 ? 0.035 : -0.015)));
    g.lineTo(S, S);
    g.lineTo(0, S);
    g.fill();
    g.fillStyle = pal.gold;
    for (const [x, y] of [
      [0.1, 0.4],
      [0.4, 0.55],
      [0.6, 0.35],
      [0.9, 0.6],
      [0.5, 0.75],
    ])
      g.fillRect(S * x, S * y, 2 * px, 2 * px);
  } else if (name === "cloak") {
    const gr = g.createLinearGradient(0, 0, 0, S);
    gr.addColorStop(0, pal.cape);
    gr.addColorStop(1, pal.cape2);
    g.fillStyle = gr;
    g.fillRect(0, 0, S, S);
    // the open front shows the red lining, widening toward the hem
    const lg = g.createLinearGradient(0, 0, 0, S);
    lg.addColorStop(0, pal.lining);
    lg.addColorStop(1, "#400818");
    g.fillStyle = lg;
    g.beginPath();
    g.moveTo(S * 0.25 - 3 * px, 0);
    g.lineTo(S * 0.25 + 3 * px, 0);
    g.lineTo(S * 0.25 + 15 * px, S);
    g.lineTo(S * 0.25 - 15 * px, S);
    g.fill();
    g.strokeStyle = "#e8be4a";
    g.lineWidth = Math.max(1, px);
    g.beginPath();
    g.moveTo(S * 0.25 - 3 * px, 0);
    g.lineTo(S * 0.25 - 15 * px, S);
    g.moveTo(S * 0.25 + 3 * px, 0);
    g.lineTo(S * 0.25 + 15 * px, S);
    g.stroke();
    g.fillStyle = pal.lining;
    g.fillRect(0, S * 0.94, S, S * 0.06);
  } else {
    g.fillStyle = pal.robe;
    g.fillRect(0, 0, S, S);
    g.strokeStyle = pal.gold;
    g.lineWidth = Math.max(1, px * 1.2);
    const step = S / 5;
    for (let i = -5; i <= 10; i++) {
      g.beginPath();
      g.moveTo(i * step, 0);
      g.lineTo(i * step + S, S);
      g.moveTo(i * step, S);
      g.lineTo(i * step + S, 0);
      g.stroke();
    }
    g.fillStyle = pal.glow;
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) g.fillRect(i * step + step / 2 - px, j * step + step / 2 - px, 2 * px, 2 * px);
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  if (era === "ps1") {
    t.magFilter = t.minFilter = NearestFilter;
    t.generateMipmaps = false;
  } else if (era === "n64") {
    t.magFilter = t.minFilter = LinearFilter;
    t.generateMipmaps = false;
  } else {
    t.anisotropy = 8;
  }
  paintCache.set(key, t);
  return t;
}

let glowTex: Texture | null = null;
function haloTexture(): Texture {
  if (glowTex) return glowTex;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, "rgba(255,255,255,1)");
  gr.addColorStop(0.3, "rgba(255,255,255,0.35)");
  gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  glowTex = new CanvasTexture(c);
  return glowTex;
}

export const snapUniform = { value: new Vector2(160, 83) };

/** PlayStation vertex snapping: every vertex lands on the screen's pixel grid, so slow motion shimmers. */
function snapped<M extends Material>(m: M): M {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uSnap = snapUniform;
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nuniform vec2 uSnap;")
      .replace("#include <project_vertex>", "#include <project_vertex>\n  { vec4 sp = gl_Position; sp.xy = floor(sp.xy / sp.w * uSnap + 0.5) / uSnap * sp.w; gl_Position = sp; }");
  };
  m.customProgramCacheKey = () => "ps1-snap";
  return m;
}

export interface MatOpts {
  tex?: Kind;
  metal?: boolean;
  two?: boolean;
  glow?: boolean;
  alpha?: number;
  flat?: boolean;
  sheen?: string;
  rough?: number;
  face?: FaceKind;
  /** painted clothing */
  paint?: PaintName;
  /** texture repeat across the surface */
  rep?: [number, number];
}

export interface Ring {
  y: number;
  rx: number;
  rz?: number;
  ox?: number;
  oz?: number;
  /** squareness 0 (ellipse) to 1 (boxy): faceted, hand-modeled cross-sections */
  sq?: number;
}

export const V = (x: number, y: number, z: number) => new Vector3(x, y, z);
const Y = new Vector3(0, 1, 0);
const TAU = Math.PI * 2;

/** Gives a geometry per-vertex shading (darker low and under things), the PS1/N64's baked lighting. */
function bakeShade(geo: BufferGeometry) {
  geo.computeBoundingBox();
  const bb = geo.boundingBox!;
  const pos = geo.getAttribute("position");
  const col = new Float32Array(pos.count * 3);
  const hgt = Math.max(0.001, bb.max.y - bb.min.y);
  for (let i = 0; i < pos.count; i++) {
    const t = (pos.getY(i) - bb.min.y) / hgt;
    const v = 0.62 + 0.38 * Math.min(1, t * 1.3);
    col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = v;
  }
  geo.setAttribute("color", new BufferAttribute(col, 3));
}

/** Builds one figure's parts for an era, in a group standing on y=0 and facing +z. */
export class Kit {
  readonly g = new Group();
  /** The group new parts go into (a rig's joint while it is being built) and that group's absolute position. */
  private cur: Group = this.g;
  private off = new Vector3();
  /** Named joints: groups pivoting at the joint, to be posed. */
  readonly parts: Record<string, Group> = {};
  /**
   * Builds parts into a named joint: everything added inside fn uses absolute figure
   * coordinates, and lands in a group that pivots at `pivot`, so it can be rotated.
   */
  rig(name: string, pivot: Vector3, fn: () => void): Group {
    const grp = new Group();
    grp.position.copy(pivot).sub(this.off);
    this.cur.add(grp);
    const prev = this.cur;
    const prevOff = this.off;
    this.cur = grp;
    this.off = pivot.clone();
    fn();
    this.cur = prev;
    this.off = prevOff;
    this.parts[name] = grp;
    return grp;
  }
  private mats = new Map<string, Material>();
  constructor(
    readonly era: Era3d,
    readonly pal: Pal,
    readonly side: Side,
    readonly lean = false,
  ) {}
  get k() {
    if (this.lean && this.era !== "ps2") return this.era === "ps1" ? 5 : 7;
    return SEG[this.era];
  }
  /** 0: PS1, 1: N64, 2: PS2. */
  get rich() {
    if (this.lean && this.era !== "ps2") return 0;
    return this.era === "ps1" ? 0 : this.era === "n64" ? 1 : 2;
  }
  pick<T>(ps1: T, n64: T, ps2: T): T {
    return this.era === "ps1" ? ps1 : this.era === "n64" ? n64 : ps2;
  }
  m(color: string, o: MatOpts = {}): Material {
    const key = JSON.stringify([color, o]);
    const hit = this.mats.get(key);
    if (hit) return hit;
    const side = o.two ? DoubleSide : undefined;
    if (this.era === "n64") {
      // Mario-64 palettes: brighter and more saturated than the others
      const c = new Color(color);
      const hsl = { h: 0, s: 0, l: 0 };
      c.getHSL(hsl);
      color = "#" + c.setHSL(hsl.h, Math.min(1, hsl.s * 1.3), Math.min(0.85, hsl.l * 1.12 + 0.03)).getHexString();
    }
    const face = o.face ? faceTexture(this.era, o.face, this.pal) : null;
    const painted = o.paint ? paintTexture(o.paint, this.pal, this.era) : null;
    const kindTex = o.tex ? paintKind(o.tex, color, this.era) : null;
    const own = face ?? painted ?? kindTex;
    let map = own;
    if (o.rep && map && !face && !painted) {
      // textures are shared; a repeat goes on a clone
      map = map.clone();
      map.repeat.set(o.rep[0], o.rep[1]);
      map.needsUpdate = true;
    }
    let mat: Material;
    if (o.glow) {
      mat =
        this.era === "ps2"
          ? new MeshPhysicalMaterial({
              color: new Color(color).multiplyScalar(0.4),
              emissive: color,
              emissiveIntensity: 1.8,
              roughness: 0.4,
              side,
              transparent: o.alpha !== undefined,
              opacity: o.alpha ?? 1,
            })
          : new MeshBasicMaterial({ color, side, transparent: o.alpha !== undefined, opacity: o.alpha ?? 1 });
    } else if (this.era === "ps2") {
      mat = new MeshPhysicalMaterial({
        color: own ? "#ffffff" : color,
        map,
        roughness: o.rough ?? (o.metal ? 0.3 : 0.55),
        metalness: o.metal ? 0.85 : 0.03,
        sheen: o.sheen ? 1 : 0,
        sheenColor: new Color(o.sheen ?? "#000000"),
        sheenRoughness: 0.5,
        envMapIntensity: o.metal ? 1.4 : 0.7,
        side,
        transparent: o.alpha !== undefined,
        opacity: o.alpha ?? 1,
      });
    } else {
      mat = new MeshLambertMaterial({
        color: own ? "#ffffff" : color,
        map,
        vertexColors: true,
        flatShading: o.flat ?? this.era === "ps1",
        side,
        transparent: o.alpha !== undefined,
        opacity: o.alpha ?? 1,
      });
    }
    if (this.era === "ps1") snapped(mat);
    this.mats.set(key, mat);
    return mat;
  }
  /** A material around an already painted texture. */
  mt(tex: Texture, o: { two?: boolean; sheen?: string; rough?: number } = {}): Material {
    const side = o.two ? DoubleSide : undefined;
    let mat: Material;
    if (this.era === "ps2") {
      mat = new MeshPhysicalMaterial({
        map: tex,
        roughness: o.rough ?? 0.6,
        metalness: 0.02,
        sheen: o.sheen ? 1 : 0,
        sheenColor: new Color(o.sheen ?? "#000000"),
        sheenRoughness: 0.5,
        envMapIntensity: 0.5,
        side,
      });
    } else mat = new MeshLambertMaterial({ map: tex, vertexColors: true, flatShading: this.era === "ps1", side });
    if (this.era === "ps1") snapped(mat);
    return mat;
  }
  add(geo: BufferGeometry, mat: Material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0): Mesh {
    if (this.era !== "ps2" && !geo.getAttribute("color")) bakeShade(geo);
    const m = new Mesh(geo, mat);
    m.position.set(x, y, z).sub(this.off);
    m.rotation.set(rx, ry, rz);
    m.castShadow = true;
    m.receiveShadow = true;
    this.cur.add(m);
    return m;
  }
  sph(r: number, mat: Material, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) {
    const m = this.add(new SphereGeometry(r, this.k, this.pick(this.lean ? 3 : 4, 4, Math.round(this.k * 0.75))), mat, x, y, z);
    m.scale.set(sx, sy, sz);
    return m;
  }
  cyl(rt: number, rb: number, h: number, mat: Material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    return this.add(new CylinderGeometry(rt, rb, h, this.k), mat, x, y, z, rx, ry, rz);
  }
  cone(r: number, h: number, mat: Material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    return this.add(new ConeGeometry(r, h, Math.max(3, Math.round(this.k * 0.75))), mat, x, y, z, rx, ry, rz);
  }
  box(w: number, h: number, d: number, mat: Material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    return this.add(new BoxGeometry(w, h, d), mat, x, y, z, rx, ry, rz);
  }
  plane(w: number, h: number, mat: Material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    return this.add(new PlaneGeometry(w, h), mat, x, y, z, rx, ry, rz);
  }
  torus(r: number, tube: number, mat: Material, x = 0, y = 0, z = 0, rx = Math.PI / 2) {
    return this.add(new TorusGeometry(r, tube, Math.max(4, Math.round(this.k * 0.4)), this.k), mat, x, y, z, rx);
  }
  /**
   * A smooth solid of revolution through elliptical rings, bottom to top; rings are
   * smoothed between (more at higher eras). `folds` ripples the radius like cloth.
   */
  loft(
    rings: Ring[],
    mat: Material,
    o: {
      x?: number;
      y?: number;
      z?: number;
      rx?: number;
      ry?: number;
      rz?: number;
      folds?: [number, number];
      sub?: number;
      seg?: number;
      uvZoom?: number;
      uvClamp?: boolean;
      vMap?: [number, number];
    } = {},
  ) {
    const sub = o.sub ?? SUB[this.era];
    const R: Ring[] = [];
    const get = (i: number) => rings[Math.max(0, Math.min(rings.length - 1, i))];
    for (let i = 0; i < rings.length - 1; i++) {
      for (let s = 0; s <= sub; s++) {
        const t = s / (sub + 1);
        const [a, b, c, d] = [get(i - 1), get(i), get(i + 1), get(i + 2)];
        const cr = (p0: number, p1: number, p2: number, p3: number) => 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);
        const f = (k: "y" | "rx" | "rz" | "ox" | "oz" | "sq") => {
          const v = (r: Ring) => (k === "rz" ? (r.rz ?? r.rx) : (r[k] ?? 0));
          return sub ? cr(v(a), v(b), v(c), v(d)) : v(b) + (v(c) - v(b)) * t;
        };
        R.push({ y: f("y"), rx: Math.max(0.0005, f("rx")), rz: Math.max(0.0005, f("rz")), ox: f("ox"), oz: f("oz"), sq: f("sq") });
      }
    }
    R.push({ ...get(rings.length - 1), rz: get(rings.length - 1).rz ?? get(rings.length - 1).rx });
    const seg = o.seg ?? this.k;
    const pos: number[] = [];
    const uv: number[] = [];
    const [fn, fa] = o.folds ?? [0, 0];
    for (let i = 0; i < R.length; i++) {
      const r = R[i];
      for (let j = 0; j <= seg; j++) {
        const a = (j / seg) * TAU;
        const fm = 1 + (this.era === "ps2" ? fa * Math.sin(a * fn + i * 0.35) : 0);
        const e = 2 / (2 + (r.sq ?? 0) * 6);
        const cs = Math.cos(a);
        const sn = Math.sin(a);
        pos.push((r.ox ?? 0) + r.rx * fm * Math.sign(cs) * Math.abs(cs) ** e, r.y, (r.oz ?? 0) + (r.rz ?? r.rx) * fm * Math.sign(sn) * Math.abs(sn) ** e);
        const raw = o.uvZoom ? 0.5 + (((j / seg - 0.25 + 1.5) % 1) - 0.5) * o.uvZoom : j / seg;
        const zu = o.uvClamp ? Math.max(0, Math.min(1, raw)) : raw;
        const vv = o.vMap ? o.vMap[0] + (o.vMap[1] - o.vMap[0]) * (i / (R.length - 1)) : i / (R.length - 1);
        uv.push(zu, vv);
      }
    }
    const idx: number[] = [];
    const w = seg + 1;
    for (let i = 0; i < R.length - 1; i++)
      for (let j = 0; j < seg; j++) {
        const a = i * w + j;
        const b = a + w;
        idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
    // flat caps
    const capIdx = (ring: number, up: boolean) => {
      const c = pos.length / 3;
      const r = R[ring];
      pos.push(r.ox ?? 0, r.y, r.oz ?? 0);
      uv.push(0.5, up ? 1 : 0);
      for (let j = 0; j < seg; j++) {
        const a = ring * w + j;
        if (up) idx.push(c, a + 1, a);
        else idx.push(c, a, a + 1);
      }
    };
    capIdx(0, false);
    capIdx(R.length - 1, true);
    const geo = new BufferGeometry();
    geo.setAttribute("position", new Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    // close the seam's shading
    const n = geo.getAttribute("normal");
    for (let i = 0; i < R.length; i++) {
      const a = i * w;
      const b = a + seg;
      const x = n.getX(a) + n.getX(b);
      const y = n.getY(a) + n.getY(b);
      const z = n.getZ(a) + n.getZ(b);
      const l = Math.hypot(x, y, z) || 1;
      n.setXYZ(a, x / l, y / l, z / l);
      n.setXYZ(b, x / l, y / l, z / l);
    }
    return this.add(geo, mat, o.x ?? 0, o.y ?? 0, o.z ?? 0, o.rx ?? 0, o.ry ?? 0, o.rz ?? 0);
  }
  /** A tapering rod from a to b with rounded ends. */
  limb(a: Vector3, b: Vector3, r0: number, r1: number, mat: Material, bulge = 0) {
    const d = b.clone().sub(a);
    const len = d.length();
    const rings: Ring[] = [];
    if (this.era === "ps1") {
      // a tapered prism with flat ends, as on FF7's models
      rings.push({ y: 0, rx: r0 }, { y: len, rx: r1 });
    } else {
      const dome = this.pick([], [], [0.9, Math.PI / 2]);
      for (const p of dome) rings.push({ y: -r0 * Math.cos(p), rx: r0 * Math.sin(p) });
      const mid = this.pick(0, 0, 0);
      if (!dome.length) rings.push({ y: 0, rx: r0 });
      for (let i = 1; i <= mid; i++) {
        const t = i / (mid + 1);
        rings.push({ y: len * t, rx: (r0 + (r1 - r0) * t) * (1 + bulge * Math.sin(t * Math.PI)) });
      }
      for (const p of [...dome].reverse()) rings.push({ y: len + r1 * Math.cos(p), rx: r1 * Math.sin(p) });
      if (!dome.length) rings.push({ y: len, rx: r1 });
    }
    const m = this.loft(rings, mat, { sub: this.era === "ps2" ? 1 : 0 });
    m.position.copy(a).sub(this.off);
    m.quaternion.copy(new Quaternion().setFromUnitVectors(Y, d.normalize()));
    return m;
  }
  /** A flat painted picture standing on a surface (an engraving, a badge). */
  decal(w: number, h: number, paint: (g: CanvasRenderingContext2D, W: number, H: number) => void, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) {
    const S = this.pick(64, 64, 256);
    const c = document.createElement("canvas");
    c.width = c.height = S;
    paint(c.getContext("2d")!, S, S);
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    if (this.era !== "ps2") t.magFilter = t.minFilter = this.era === "ps1" ? NearestFilter : LinearFilter;
    t.generateMipmaps = this.era === "ps2";
    const mat =
      this.era === "ps2"
        ? new MeshPhysicalMaterial({ map: t, transparent: true, roughness: 0.7, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })
        : new MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    if (this.era === "ps1") snapped(mat);
    const m = new Mesh(new PlaneGeometry(w, h), mat);
    m.position.set(x, y, z).sub(this.off);
    m.rotation.set(rx, ry, rz);
    this.cur.add(m);
    return m;
  }
  /** A glowing halo (the PS2 era's bloomed lights). */
  halo(color: string, size: number, x: number, y: number, z: number) {
    if (this.era !== "ps2") return;
    const s = new Sprite(new SpriteMaterial({ map: haloTexture(), color, blending: AdditiveBlending, depthWrite: false, transparent: true }));
    s.scale.set(size * 0.6, size * 0.6, 1);
    s.position.set(x, y, z).sub(this.off);
    this.cur.add(s);
  }
  /** A head: a smoothed ovoid wearing a painted face. */
  head(
    r: number,
    face: FaceKind,
    x: number,
    y: number,
    z: number,
    o: { w?: number; h?: number; d?: number; chin?: number; mat?: Material; uvZoom?: number; uvClamp?: boolean; noNose?: boolean; noEars?: boolean } = {},
  ) {
    const mat = o.mat ?? this.m(face === "wolf" ? this.pal.fur : face === "treant" ? this.pal.bark : this.pal.skin, { face });
    const w = o.w ?? 1;
    const h = o.h ?? 1.08;
    const d = o.d ?? 1;
    const chin = o.chin ?? 0.78;
    const rings: Ring[] = [
      { y: -r * h, rx: r * 0.001 },
      { y: -r * h * 0.85, rx: r * 0.42 * chin * w, rz: r * 0.4 * chin * d },
      { y: -r * h * 0.45, rx: r * 0.82 * w, rz: r * 0.8 * d },
      { y: 0, rx: r * w, rz: r * d },
      { y: r * h * 0.5, rx: r * 0.93 * w, rz: r * 0.92 * d },
      { y: r * h * 0.85, rx: r * 0.6 * w, rz: r * 0.58 * d },
      { y: r * h, rx: r * 0.001 },
    ];
    if ((face === "human" || face === "vamp") && !o.noNose && !o.noEars) {
      // a nose and a pair of ears, modeled, as on Mario and the FFX cast
      const sk = this.m(this.pal.skin);
      if (this.era === "ps2") {
        this.sph(r * 0.17, sk, x, y - r * 0.12, z + r * 0.95 * d, 0.8, 1, 1.1);
        for (const s of [-1, 1]) this.sph(r * 0.2, sk, x + s * r * 0.97 * w, y - r * 0.05, z - r * 0.1, 0.4, 1, 0.75);
      } else {
        this.cone(r * 0.14, r * 0.34, sk, x, y - r * 0.12, z + r * 0.98 * d, Math.PI / 2);
        for (const s of [-1, 1]) this.cone(r * 0.16, r * 0.3, sk, x + s * r * 1.0 * w, y - r * 0.05, z - r * 0.1, 0, 0, (s * -Math.PI) / 2);
      }
    }
    return this.loft(rings, mat, { x, y, z, uvZoom: o.uvZoom, uvClamp: o.uvClamp, seg: this.lean && this.era !== "ps2" ? this.pick(7, 8, 26) : HEADSEG[this.era] });
  }
}

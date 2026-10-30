// Hand-painted color textures for every console era. The same painters run at each
// console's texture size (32px PS1, 64px N64, 256px PS2), so the PS1 gets a few
// chunky painted shapes and the PS2 gets fine bricks, hair strokes and moss, and
// all the detail lives in the picture, as on the real models (FF7's clothes and
// FFX's armor trim are painted, not modeled).
import { CanvasTexture, Color, LinearFilter, LinearMipmapLinearFilter, NearestFilter, RepeatWrapping, SRGBColorSpace, type Texture } from "three";

export type Era3d = "ps1" | "n64" | "ps2";
export type Kind = "plain" | "granite" | "stone" | "bark" | "fur" | "cloth" | "leaf" | "metal" | "dirt";
export const PAINT_SIZE: Record<Era3d, number> = { ps1: 32, n64: 64, ps2: 256 };

export const hash = (x: number, y: number, k = 0) => {
  let h = (x * 374761393 + y * 668265263 + k * 2147483647) | 0;
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

export function filter(t: Texture, era: Era3d) {
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  if (era === "ps1") {
    t.magFilter = t.minFilter = NearestFilter;
    t.generateMipmaps = false;
  } else if (era === "n64") {
    t.magFilter = t.minFilter = LinearFilter;
    t.generateMipmaps = false;
  } else {
    t.magFilter = LinearFilter;
    t.minFilter = LinearMipmapLinearFilter;
    t.anisotropy = 8;
  }
  return t;
}

const cache = new Map<string, Texture>();

/** A painted surface of one kind in one color. */
export function paintKind(kind: Kind, hex: string, era: Era3d): Texture {
  const key = kind + hex + era;
  const hit = cache.get(key);
  if (hit) return hit;
  const S = PAINT_SIZE[era];
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d")!;
  const base = new Color(hex);
  const tone = (k: number) => "#" + base.clone().multiplyScalar(Math.max(0, k)).getHexString();
  const u = S / 64; // one "pixel" of the 64px design
  const R = (n: number) => Math.round(n);
  const rect = (x: number, y: number, w: number, h: number) => g.fillRect(R(x), R(y), Math.max(1, R(w)), Math.max(1, R(h)));
  g.fillStyle = tone(1);
  g.fillRect(0, 0, S, S);

  if (kind === "stone") {
    const rows = era === "ps2" ? 6 : 4;
    const bh = S / rows;
    for (let r = 0; r < rows; r++) {
      const off = r % 2 ? S / 4 : 0;
      for (let b = -1; b < 3; b++) {
        const x = off + (b * S) / 2;
        g.fillStyle = tone(0.84 + hash(b, r, 5) * 0.3);
        rect(x, r * bh, S / 2, bh);
        g.fillStyle = tone(1.22);
        rect(x, r * bh, S / 2, Math.max(1, u * 0.8));
        g.fillStyle = tone(0.7);
        rect(x, (r + 1) * bh - Math.max(1, u * 0.8), S / 2, Math.max(1, u * 0.8));
      }
      g.fillStyle = tone(0.45);
      rect(0, r * bh, S, Math.max(1, u * 0.7));
      for (let b = -1; b < 3; b++) rect(off + (b * S) / 2, r * bh, Math.max(1, u * 0.7), bh);
    }
    if (era !== "ps1") {
      for (let i = 0; i < S / 3; i++) {
        g.fillStyle = tone(0.7);
        rect(hash(i, 1, 2) * S, hash(i, 2, 3) * S, u * (1 + hash(i, 3, 4) * 2), u);
      }
      g.fillStyle = "rgba(70,110,50,0.38)";
      for (let i = 0; i < 6; i++) {
        g.beginPath();
        g.ellipse(hash(i, 5, 6) * S, S * (0.86 + hash(i, 6, 7) * 0.14), u * 6, u * 3, 0, 0, Math.PI * 2);
        g.fill();
      }
    }
  } else if (kind === "bark") {
    for (let x = 0; x < S;) {
      const w = u * (1 + hash(x, 1, 9) * 2.4);
      g.fillStyle = tone(0.55 + hash(x, 2, 9) * 0.5);
      rect(x, 0, w, S);
      if (era !== "ps1" && hash(x, 3, 9) > 0.5) {
        g.fillStyle = tone(1.25);
        rect(x, 0, Math.max(1, w * 0.3), S);
      }
      x += w;
    }
    g.fillStyle = tone(0.4);
    for (let i = 0; i < (era === "ps1" ? 2 : 5); i++) {
      const x = hash(i, 4, 5) * S;
      const y = hash(i, 5, 5) * S;
      g.beginPath();
      g.ellipse(x, y, u * 2.4, u * 4, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = tone(0.7);
      g.beginPath();
      g.ellipse(x, y, u * 1.2, u * 2.4, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = tone(0.4);
    }
  } else if (kind === "fur") {
    for (let i = 0; i < (S * S) / (era === "ps1" ? 30 : 36); i++) {
      g.fillStyle = tone(0.66 + hash(i, 1, 3) * 0.6);
      const x = hash(i, 2, 3) * S;
      const y = hash(i, 3, 3) * S;
      if (era === "ps1") rect(x, y, 2, 1);
      else {
        g.strokeStyle = g.fillStyle;
        g.lineWidth = Math.max(1, u * 0.7);
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + u * 1.2, y + u * (2 + hash(i, 4, 3) * 3));
        g.stroke();
      }
    }
  } else if (kind === "leaf") {
    for (let i = 0; i < S / 2; i++) {
      g.fillStyle = tone(0.7 + hash(i, 1, 4) * 0.6);
      const x = hash(i, 2, 4) * S;
      const y = hash(i, 3, 4) * S;
      g.beginPath();
      g.ellipse(x, y, u * 3, u * 2.2, hash(i, 4, 4) * 3, 0, Math.PI * 2);
      g.fill();
      if (era === "ps2") {
        g.strokeStyle = tone(0.55);
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(x - u * 2, y);
        g.lineTo(x + u * 2, y);
        g.stroke();
      }
    }
  } else if (kind === "metal") {
    const gr = g.createLinearGradient(0, 0, S / 2, 0);
    gr.addColorStop(0, tone(0.65));
    gr.addColorStop(0.5, tone(1.35));
    gr.addColorStop(1, tone(0.65));
    g.fillStyle = gr;
    g.fillRect(0, 0, S, S);
    g.fillStyle = gr;
    g.fillRect(S / 2, 0, S / 2, S);
    g.fillStyle = tone(0.5);
    rect(0, S * 0.08, S, u);
    rect(0, S * 0.92 - u, S, u);
    for (let i = 0; i < 6; i++) {
      g.fillStyle = tone(1.5);
      rect((S * (i + 0.5)) / 6, S * 0.2, u * 1.4, u * 1.4);
      rect((S * (i + 0.5)) / 6, S * 0.76, u * 1.4, u * 1.4);
    }
    if (era === "ps2") {
      g.strokeStyle = tone(0.6);
      g.lineWidth = u * 0.6;
      g.beginPath();
      for (let x = 0; x <= S; x += u * 4) g.lineTo(x, S * (0.5 + (Math.round(x / (u * 4)) % 2 ? 0.06 : -0.06)));
      g.stroke();
    }
  } else if (kind === "granite") {
    for (let i = 0; i < (S * S) / (era === "ps1" ? 18 : 28); i++) {
      g.fillStyle = tone(hash(i, 1, 6) > 0.5 ? 0.78 : 1.18);
      rect(hash(i, 2, 6) * S, hash(i, 3, 6) * S, u, u);
    }
    g.fillStyle = "rgba(70,100,60,0.32)";
    for (let i = 0; i < 5; i++) {
      g.beginPath();
      g.ellipse(hash(i, 4, 7) * S, S * (0.8 + hash(i, 5, 7) * 0.2), u * 5, u * 3, 0, 0, Math.PI * 2);
      g.fill();
    }
    g.strokeStyle = tone(0.5);
    g.lineWidth = Math.max(1, u * 0.7);
    g.beginPath();
    g.moveTo(S * 0.2, S * 0.1);
    g.lineTo(S * 0.3, S * 0.3);
    g.lineTo(S * 0.24, S * 0.45);
    g.stroke();
  } else if (kind === "dirt") {
    for (let i = 0; i < S / 2; i++) {
      g.fillStyle = tone(0.6 + hash(i, 1, 8) * 0.7);
      g.beginPath();
      g.ellipse(hash(i, 2, 8) * S, hash(i, 3, 8) * S, u * (1 + hash(i, 4, 8) * 3), u * (1 + hash(i, 5, 8) * 2), 0, 0, Math.PI * 2);
      g.fill();
    }
  } else if (kind === "cloth") {
    for (let x = 0; x < S; x += u * 4) {
      g.fillStyle = tone(0.88 + hash(x, 1, 2) * 0.2);
      rect(x, 0, u * 2, S);
    }
  } else {
    const gr = g.createLinearGradient(0, 0, 0, S);
    gr.addColorStop(0, tone(1.12));
    gr.addColorStop(1, tone(0.82));
    g.fillStyle = gr;
    g.fillRect(0, 0, S, S);
  }
  // a painter's light: lit from the upper left
  const lg = g.createLinearGradient(0, 0, S, S);
  lg.addColorStop(0, "rgba(255,255,255,0.10)");
  lg.addColorStop(1, "rgba(0,0,0,0.16)");
  g.fillStyle = lg;
  g.fillRect(0, 0, S, S);
  const t = filter(new CanvasTexture(c), era);
  cache.set(key, t);
  return t;
}

export const shade = (hex: string, k: number) => "#" + new Color(hex).multiplyScalar(k).getHexString();

/** Paints in a 128-unit design space, then reduces to the console's texture size (the same artwork at 32, 64 and 256px). */
export function design(era: Era3d, draw: (g: CanvasRenderingContext2D) => void): Texture {
  const S = PAINT_SIZE[era];
  const D = era === "ps2" ? 256 : 128;
  const big = document.createElement("canvas");
  big.width = big.height = D;
  const g = big.getContext("2d")!;
  g.scale(D / 128, D / 128);
  draw(g);
  const out = document.createElement("canvas");
  out.width = out.height = S;
  const o = out.getContext("2d")!;
  o.imageSmoothingEnabled = true;
  o.imageSmoothingQuality = "high";
  o.drawImage(big, 0, 0, S, S);
  return filter(new CanvasTexture(out), era);
}

export const poly = (g: CanvasRenderingContext2D, pts: [number, number][]) => {
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
};

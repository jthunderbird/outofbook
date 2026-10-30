// The 8-bit and 16-bit pieces as pictures: the frames of every animation drawn
// once from the skeleton sprites, and a piece in any mode of an action (cut in two,
// shattered into its pixels, burned, withered, squashed, sunk through a portal or
// dropped out of one) drawn into a cell, a canvas with room round the sprite for
// whatever flies off it. The game shows a cell on an upright card; the mockup's
// stage draws the same way onto its tile board.
import { PORTAL, type Actor, type Anim } from "./action";
import { Sprite } from "./kit2d";
import { PAL, type Pal, type Role, type Side } from "./palettes";
import { CYCLE, FRAMES, drawSprite, type PixelEra } from "./sprites";

const hash = (x: number, y = 0, k = 0) => {
  let h = (x * 374761393 + y * 668265263 + k * 2147483647) | 0;
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const ease = (v: number) => v * v * (3 - 2 * v);

/** Sprite size, the pixels to a square the effects and offsets are drawn at, and how far below the sprite's top the floor lies. */
export const PIXEL: Record<PixelEra, { size: number; tile: number; feet: number; outline: string }> = {
  8: { size: 16, tile: 16, feet: 17, outline: "#101018" },
  16: { size: 32, tile: 24, feet: 34, outline: "sel" },
};

interface Px {
  x: number;
  y: number;
  r: number;
  g: number;
  b: number;
}

const sprites = new Map<string, HTMLCanvasElement>();
const pixels = new Map<string, Px[]>();

/** One frame of a piece's animation as a sprite-sized canvas. */
export function spriteFrame(era: PixelEra, role: Role, side: Side, anim: Anim, f: number) {
  const key = `${era}${role}${side}${anim}${f}`;
  let c = sprites.get(key);
  if (!c) {
    const { size, outline } = PIXEL[era];
    const s = new Sprite(size);
    drawSprite(era, role, PAL.storm[side] as Pal, anim, f, s);
    c = document.createElement("canvas");
    c.width = c.height = size;
    s.render(outline, c.getContext("2d")!, 0, 0);
    sprites.set(key, c);
  }
  return c;
}

function pixelsOf(era: PixelEra, role: Role, side: Side, anim: Anim, f: number) {
  const key = `${era}${role}${side}${anim}${f}`;
  let list = pixels.get(key);
  if (!list) {
    const c = spriteFrame(era, role, side, anim, f);
    const d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
    list = [];
    for (let y = 0; y < c.height; y++)
      for (let x = 0; x < c.width; x++) {
        const o = (y * c.width + x) * 4;
        if (d[o + 3] > 128) list.push({ x, y, r: d[o], g: d[o + 1], b: d[o + 2] });
      }
    pixels.set(key, list);
  }
  return list;
}

/** Which frame of an animation an actor shows at time tm (seconds). */
export function frameOf(era: PixelEra, role: Role, a: Pick<Actor, "anim" | "ap">, tm: number) {
  const n = FRAMES[era][a.anim];
  return a.anim === "walk"
    ? Math.floor(tm * n * CYCLE[role]) % n
    : a.anim === "idle"
      ? Math.floor((tm * n) / 2.6) % n
      : a.anim === "attack" || a.anim === "cast"
        ? Math.min(n - 1, Math.floor(a.ap * n))
        : Math.min(n - 1, Math.round(a.ap * (n - 1)));
}

/** A cell's geometry: sprite size, pixels to a square, canvas size, where the floor lies in it and where the sprite's left edge does. */
export function cellOf(era: PixelEra) {
  const { size, tile, feet } = PIXEL[era];
  const w = size * 3;
  const h = Math.round(size * 3.6);
  return { size, tile, feet, w, h, floor: h - size, left: size };
}

/** Draws a piece as the actor is (its mode and animation) into a cell of cellOf(era)'s size, cleared first. */
export function drawCell(era: PixelEra, ctx: CanvasRenderingContext2D, role: Role, side: Side, a: Actor, tm: number) {
  const cell = cellOf(era);
  ctx.clearRect(0, 0, cell.w, cell.h);
  if (a.mode === "hidden") return;
  const { size, tile: T, feet } = cell;
  const fi = frameOf(era, role, a, tm);
  const spr = spriteFrame(era, role, side, a.anim, fi);
  const px = Math.round(cell.left + a.shake * T);
  const py0 = cell.floor - feet - Math.round(a.lift * T);
  const py = a.mode === "sink" ? py0 + Math.round(a.p * size * 0.95) : py0;
  const flip = a.face < 0;
  const draw = (x: number, y: number, w = size, h = size, alpha = 1) => {
    ctx.globalAlpha = alpha;
    if (flip) {
      ctx.save();
      ctx.translate(x + w, y);
      ctx.scale(-1, 1);
      ctx.drawImage(spr, 0, 0, w, h);
      ctx.restore();
    } else ctx.drawImage(spr, x, y, w, h);
    ctx.globalAlpha = 1;
  };
  const px1 = (x: number, y: number, r: number, g: number, b: number, alpha = 1, s = 1) => {
    ctx.fillStyle = `rgba(${r | 0},${g | 0},${b | 0},${alpha})`;
    ctx.fillRect(Math.round(x), Math.round(y), s, s);
  };
  const list = pixelsOf(era, role, side, a.anim, fi);
  const p = a.p;
  const footX = px + size / 2;
  const bobTilt = Math.round(a.tilt * 4); // a lean is a one or two pixel shear
  const mirror = (x: number) => (flip ? px + size - 1 - (x - px) : x);
  switch (a.mode) {
    case "emerge": {
      // dropping out of a portal above: only what is below the portal's plane shows
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, Math.round(cell.floor - PORTAL * T), cell.w, cell.h);
      ctx.clip();
      draw(px, py);
      ctx.restore();
      break;
    }
    case "sink": {
      // dropping through a portal on the ground: only what is above the floor shows
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, cell.w, py0 + feet - 3);
      ctx.clip();
      draw(px, py);
      ctx.restore();
      break;
    }
    case "normal":
      if (a.sc !== 1) {
        const w = Math.round(size * a.sc);
        draw(footX - w / 2, py + (size - 3) - w + 3, w, w);
      } else if (bobTilt && !flip) {
        for (let y = 0; y < size; y++) {
          const sh = Math.round(((size - y) / size) * bobTilt);
          ctx.drawImage(spr, 0, y, size, 1, px + sh, py + y, size, 1);
        }
      } else draw(px, py);
      break;
    case "squash": {
      const sw = Math.round(size * (1 + 0.5 * p));
      const sh = Math.max(2, Math.round(size * (1 - 0.85 * p)));
      draw(footX - sw / 2, py + (size - 3) - sh + 3, sw, sh, 1 - 0.3 * p);
      break;
    }
    case "cut": {
      // sliced on a diagonal; the halves slide apart and fade
      const k = ease(p);
      const alpha = 1 - ease(clamp((p - 0.65) / 0.35));
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(px - 4, py - 4);
      ctx.lineTo(px + size + 4, py - 4);
      ctx.lineTo(px - 4, py + size + 4);
      ctx.closePath();
      ctx.clip();
      draw(px + Math.round(k * size * 0.3), py - Math.round(k * size * 0.28), size, size, alpha);
      ctx.restore();
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(px + size + 4, py - 4);
      ctx.lineTo(px + size + 4, py + size + 4);
      ctx.lineTo(px - 4, py + size + 4);
      ctx.closePath();
      ctx.clip();
      draw(px - Math.round(k * size * 0.12), py + Math.round(k * size * 0.1), size, size, alpha);
      ctx.restore();
      break;
    }
    case "shatter":
    case "rebuild": {
      const q = a.mode === "shatter" ? p : 1 - p;
      if (q <= 0.001) {
        draw(px, py);
        break;
      }
      list.forEach((v, i) => {
        const h1 = hash(i, 1, 7);
        const h2 = hash(i, 2, 7);
        if (h1 > 1 - q * 1.15) return;
        const fx = (h1 - 0.5) * q * T * 1.6;
        const fy = -(h2 * 0.9) * q * T * 0.8 + q * q * T * 1.1;
        px1(mirror(px + v.x) + fx, py + v.y + fy, v.r, v.g, v.b, 1 - ease(clamp((q - 0.7) / 0.3)));
      });
      break;
    }
    case "burn": {
      // flames climb the figure; what burns turns to embers and ash and lifts away
      const front = size * (1.15 - 1.3 * p);
      const ember = era === 8 ? ["#ffffff", "#ffd23a", "#ff7a1a", "#c82010"] : ["#fff4b0", "#ffd23a", "#ff7a1a", "#c82010", "#401010"];
      list.forEach((v, i) => {
        if (v.y > front) {
          const hh = hash(i, Math.floor(p * 14), 3);
          if (hh < (p - 0.55) * 1.8) return;
          const c = ember[Math.min(ember.length - 1, Math.floor(hash(i, Math.floor(p * 12), 9) * (p > 0.8 ? ember.length : 3)))];
          const n = parseInt(c.slice(1), 16);
          px1(mirror(px + v.x), py + v.y - Math.max(0, p - 0.6) * 8 * hash(i, 5, 5), (n >> 16) & 255, (n >> 8) & 255, n & 255);
        } else px1(mirror(px + v.x) + a.shake * T, py + v.y, v.r, v.g, v.b);
      });
      break;
    }
    case "wither": {
      // drained of color, shrinking, then blown away in grains
      const sy = 1 - 0.4 * p;
      list.forEach((v, i) => {
        if (hash(i, 3, 3) < (p - 0.6) * 2.5) return;
        const g = 0.3 * v.r + 0.59 * v.g + 0.11 * v.b;
        const k = Math.min(1, p * 1.4);
        const ry = Math.round(py + (size - 3) - (size - 3 - v.y) * sy);
        px1(
          mirror(px + v.x) + Math.max(0, p - 0.6) * hash(i, 4, 4) * 8,
          ry - Math.max(0, p - 0.6) * hash(i, 6, 6) * 6,
          v.r + (g * 0.7 - v.r) * k,
          v.g + (g * 0.7 - v.g) * k,
          v.b + (g * 0.75 - v.b) * k,
        );
      });
      break;
    }
  }
}

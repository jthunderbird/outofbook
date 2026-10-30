// The 8-bit and 16-bit effects, drawn by hand for each era onto a pane (a canvas
// with a tile size and a way to find where a square's foot lies on it). The 8-bit
// effects use a few flat colors and stepped frames (a square-ringed portal,
// three-color flames, a white zigzag bolt); the 16-bit ones use layered rings,
// gradients and dithered glow (a swirling multicolored gate, flames with sparks,
// a glowing branching bolt). Shared by the mockup's stage and the game's cards.
import { PORTAL, type Fx } from "./action";
import { PAL } from "./palettes";
import type { PixelEra } from "./sprites";
import { thornFx2d } from "./thorn/fx2d";

/** Where effects are drawn. */
export interface Pane {
  ctx: CanvasRenderingContext2D;
  era: PixelEra;
  /** Pixels to a square. */
  T: number;
  /** The canvas size, and the y that the sky begins at (a bolt falls from it). */
  w: number;
  h: number;
  top: number;
  /** The 8-bit bolt flashes the whole picture white; false where the pane is only a patch of one (the game's cards). */
  glare?: boolean;
  /** The pixel at the foot of the square (x, y) in board terms: the middle of its bottom edge. */
  center(x: number, y: number): readonly [number, number];
}

const hash = (x: number, y = 0, k = 0) => {
  let h = (x * 374761393 + y * 668265263 + k * 2147483647) | 0;
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const ease = (v: number) => v * v * (3 - 2 * v);

export function fxBack(p: Pane, f: Fx, tm: number) {
  if (f.kind === "pit") pit(p, f, tm);
  if (f.kind === "portal") portal(p, f, tm, "back");
}
export function fxFront(p: Pane, f: Fx, tm: number) {
  switch (f.kind) {
    case "portal":
      return portal(p, f, tm, "front");
    case "bolt":
      return bolt(p, f, tm);
    case "slash":
      return slash(p, f);
    case "dust":
      return dust(p, f);
    case "flash":
      return flash(p, f);
    case "debris":
      return debris(p, f);
    case "wither":
      return wither(p, f, tm);
    case "charge":
      return charge(p, f, tm);
    default:
      thornFx2d(p, f, tm);
  }
}
function pixelEllipse(p: Pane, cx: number, cy: number, rx: number, ry: number, thick: number, color: string, part: "back" | "front" = "back") {
  const { ctx } = p;
  ctx.fillStyle = color;
  for (let y = -ry; y <= ry; y++)
    for (let x = -rx; x <= rx; x++) {
      const d = (x / rx) ** 2 + (y / ry) ** 2;
      const inner = ((x / Math.max(1, rx - thick)) ** 2 + (y / Math.max(1, ry - thick * 0.6)) ** 2) as number;
      if (d <= 1 && inner > 1 && (part === "front" ? y > 0 : y <= 0)) ctx.fillRect(Math.round(cx + x), Math.round(cy + y), 1, 1);
    }
}
/** The portal in two halves, so a piece can pass through it: the beam and the far half of each ring behind, the near half in front. */
function portal(p: Pane, f: Fx, tm: number, part: "back" | "front") {
  const { ctx, T } = p;
  const [cx, base] = p.center(f.x, f.y);
  const cy = base - (f.lift ?? PORTAL) * T;
  const k = ease(f.p);
  if (k < 0.02) return;
  const rx = Math.round(T * 0.62 * k);
  const ry = Math.max(2, Math.round(rx * 0.42));
  const step = Math.floor(tm * 10);
  const back = part === "back";
  if (p.era === 8) {
    const cols = ["#ffffff", "#7ae0ff", "#3a5ae8"];
    if (back) {
      // a pale column of light down to the ground, stepping each frame
      ctx.fillStyle = step % 2 ? "#7ae0ff" : "#bfefff";
      const w = Math.max(2, Math.round(rx * 0.8));
      ctx.fillRect(Math.round(cx - w / 2), cy, w, base - cy - 2);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(Math.round(cx - 1), cy, 2, base - cy - 2);
      ctx.fillStyle = cols[(step + 2) % 3];
      ctx.fillRect(Math.round(cx - rx * 0.4), Math.round(cy - 1), Math.round(rx * 0.8), 2);
    }
    pixelEllipse(p, cx, cy, rx, ry, 2, cols[step % 3], part);
    pixelEllipse(p, cx, cy, Math.round(rx * 0.7), Math.round(ry * 0.7), 2, cols[(step + 1) % 3], part);
  } else {
    // a Chrono Trigger style gate: the beam, then rings of other colors turning inside each other
    const colors = ["#ff5ad0", "#ffd23a", "#5affb0", "#5ac8ff", "#a070ff"];
    if (back) {
      const g = ctx.createLinearGradient(0, cy, 0, base);
      g.addColorStop(0, "rgba(180,240,255,0.85)");
      g.addColorStop(1, "rgba(120,180,255,0.15)");
      ctx.fillStyle = g;
      ctx.fillRect(Math.round(cx - rx * 0.6), cy, Math.round(rx * 1.2), base - cy - 2);
      const rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, rx * 0.5);
      rg.addColorStop(0, "rgba(255,255,255,0.95)");
      rg.addColorStop(1, "rgba(90,200,255,0)");
      ctx.fillStyle = rg;
      ctx.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);
    }
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, back ? 0 : cy, p.w, back ? cy : p.h);
    ctx.clip();
    colors.forEach((c, i) => {
      const r = 1 - i * 0.17;
      ctx.strokeStyle = c;
      ctx.lineWidth = 2;
      for (let s = 0; s < 3; s++) {
        const a0 = tm * (3 + i) * (i % 2 ? -1 : 1) + s * 2.09;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx * r, ry * r, 0, a0, a0 + 1.5);
        ctx.stroke();
      }
    });
    ctx.restore();
    if (back)
      for (let i = 0; i < 6; i++) {
        const a = hash(i, Math.floor(tm * 8)) * 6.28;
        ctx.fillStyle = colors[i % 5];
        ctx.fillRect(Math.round(cx + Math.cos(a) * rx * 0.9), Math.round(cy + Math.sin(a) * ry * 0.9), 1, 1);
      }
  }
}
function pit(p: Pane, f: Fx, tm: number) {
  const { ctx, T } = p;
  const [cx, base] = p.center(f.x, f.y);
  const cy = base - T * 0.18;
  const k = ease(f.p);
  if (k < 0.02) return;
  const rx = Math.round(T * 0.5 * k);
  const ry = Math.max(2, Math.round(rx * 0.4));
  ctx.fillStyle = p.era === 8 ? "#300808" : "#1a0408";
  for (let y = -ry; y <= ry; y++) ctx.fillRect(cx - Math.round(rx * Math.sqrt(1 - (y / ry) ** 2)), cy + y, Math.round(rx * Math.sqrt(1 - (y / ry) ** 2)) * 2, 1);
  const n = p.era === 8 ? 5 : 7;
  const frame = Math.floor(tm * (p.era === 8 ? 10 : 18));
  for (let i = 0; i < n; i++) {
    const fxp = cx + (i - (n - 1) / 2) * ((rx * 1.6) / n);
    const h = T * 0.95 * k * (0.55 + 0.45 * hash(i, frame, 3));
    const w = Math.max(2, Math.round(rx * 0.5));
    if (p.era === 8) {
      const cols = ["#c82010", "#ff7a1a", "#ffd23a"];
      cols.forEach((c, j) => {
        ctx.fillStyle = c;
        const hh = Math.round(h * (1 - j * 0.28));
        const ww = Math.max(1, w - j * 2);
        ctx.fillRect(Math.round(fxp - ww / 2), Math.round(cy - hh), ww, hh);
        ctx.fillRect(Math.round(fxp - ww / 4), Math.round(cy - hh - 2), Math.max(1, ww / 2), 2);
      });
    } else {
      const g = ctx.createLinearGradient(0, cy - h, 0, cy);
      g.addColorStop(0, "#fff4b0");
      g.addColorStop(0.35, "#ffb02a");
      g.addColorStop(0.75, "#e03a10");
      g.addColorStop(1, "#701008");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(fxp - w / 2, cy);
      ctx.quadraticCurveTo(fxp - w / 2 - 1, cy - h * 0.5, fxp + (hash(i, frame, 8) - 0.5) * 3, cy - h);
      ctx.quadraticCurveTo(fxp + w / 2 + 1, cy - h * 0.5, fxp + w / 2, cy);
      ctx.fill();
    }
  }
  if (p.era === 16)
    for (let i = 0; i < 8; i++) {
      const a = hash(i, frame, 11);
      ctx.fillStyle = a > 0.5 ? "#ffd23a" : "#ff7a1a";
      ctx.fillRect(Math.round(cx + (hash(i, frame, 12) - 0.5) * rx * 2), Math.round(cy - a * T * 1.4 * k), 1, 1);
    }
}
function bolt(p: Pane, f: Fx, tm: number) {
  const { ctx, T } = p;
  const [x1, y1] = p.center(f.x2 ?? f.x, f.y2 ?? f.y);
  const [x0, y0] = p.center(f.x, f.y);
  const sky = (f.lift ?? 0) > 2;
  const sx = sky ? x0 + 3 : x1;
  const sy = sky ? p.top : y1 - T * (f.lift ?? 0.5);
  const ex = sky ? x0 : x0;
  const ey = y0 - T * 0.5;
  const seed = Math.floor(tm * (p.era === 8 ? 12 : 20));
  const pts: [number, number][] = [[sx, sy]];
  const n = 8;
  for (let i = 1; i < n; i++) {
    const t = i / n;
    pts.push([sx + (ex - sx) * t + (hash(i, seed, 1) - 0.5) * T * 0.7, sy + (ey - sy) * t + (hash(i, seed, 2) - 0.5) * T * 0.3]);
  }
  pts.push([ex, ey]);
  const strike = (w: number, col: string, a = 1) => {
    ctx.strokeStyle = col;
    ctx.globalAlpha = a;
    ctx.lineWidth = w;
    ctx.lineJoin = "miter";
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(Math.round(x), Math.round(y)) : ctx.moveTo(Math.round(x), Math.round(y))));
    ctx.stroke();
    ctx.globalAlpha = 1;
  };
  if (p.era === 8) {
    strike(3, "#7ae0ff");
    strike(1, "#ffffff");
    if (seed % 2 && p.glare !== false) {
      ctx.fillStyle = "rgba(255,255,255,0.35)";
      ctx.fillRect(0, 0, p.w, p.h);
    }
  } else {
    strike(9, "#5ac8ff", 0.2);
    strike(5, "#8fe8ff", 0.45);
    strike(2, "#ffffff");
    for (let b = 0; b < 2; b++) {
      const [bx0, by0] = pts[2 + b * 2];
      ctx.strokeStyle = "#bfefff";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(Math.round(bx0), Math.round(by0));
      ctx.lineTo(Math.round(bx0 + (b ? 9 : -9)), Math.round(by0 + 6 + hash(b, seed, 4) * 4));
      ctx.stroke();
    }
    const g = ctx.createRadialGradient(ex, ey, 0, ex, ey, T * 0.7);
    g.addColorStop(0, "rgba(255,255,255,0.9)");
    g.addColorStop(1, "rgba(90,200,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(ex - T, ey - T, T * 2, T * 2);
  }
}
function slash(p: Pane, f: Fx) {
  const { ctx, T } = p;
  const [cx, base] = p.center(f.x, f.y);
  const cy = base - (f.lift ?? 0.5) * T;
  const R = T * 0.7;
  const head = -2.2 + 2.6 * ease(f.p);
  const fade = 1 - clamp((f.p - 0.7) / 0.3);
  if (p.era === 8) {
    ctx.fillStyle = "#ffffff";
    for (let a = head - 0.9; a <= head; a += 0.06) ctx.fillRect(Math.round(cx + Math.cos(a) * R), Math.round(cy + Math.sin(a) * R * 0.8), 2, 2);
  } else {
    ctx.lineCap = "round";
    for (let i = 0; i < 6; i++) {
      const a0 = head - 1.3 + i * 0.2;
      ctx.strokeStyle = i > 3 ? "#ffffff" : i > 1 ? "#bfefff" : "#5ac8ff";
      ctx.globalAlpha = fade * (0.2 + i * 0.15);
      ctx.lineWidth = 1 + i * 0.9;
      ctx.beginPath();
      ctx.arc(cx, cy, R, a0, a0 + 0.3);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    for (let i = 0; i < 5; i++) {
      const a = head - hash(i, 1, 1) * 0.6;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(Math.round(cx + Math.cos(a) * (R + hash(i, 2, 2) * 8)), Math.round(cy + Math.sin(a) * (R + hash(i, 3, 3) * 8)), 1, 1);
    }
  }
}
function dust(p: Pane, f: Fx) {
  const { ctx, T } = p;
  const [cx, base] = p.center(f.x, f.y);
  for (let i = 0; i < 6; i++) {
    const dir = i < 3 ? -1 : 1;
    const d = f.p * T * (0.2 + hash(i, 1) * 0.4);
    const x = cx + dir * d;
    const y = base - 3 - f.p * T * 0.25 * hash(i, 2);
    ctx.fillStyle = p.era === 8 ? "#c8c8d0" : `rgba(210,210,225,${(1 - f.p) * 0.7})`;
    const s = p.era === 8 ? 2 : 2 + Math.round(f.p * 2);
    if (p.era === 8 && f.p > 0.7) continue;
    ctx.fillRect(Math.round(x), Math.round(y), s, s);
  }
}
function flash(p: Pane, f: Fx) {
  const { ctx, T } = p;
  const [cx, base] = p.center(f.x, f.y);
  const cy = base - T * 0.5;
  const k = ease(f.p);
  if (p.era === 8) {
    if (f.p > 0.7) return;
    const r = Math.round(T * (0.3 + k * 0.5));
    ctx.fillStyle = f.p < 0.3 ? "#ffffff" : "#7ae0ff";
    ctx.fillRect(cx - r, cy - 2, r * 2, 4);
    ctx.fillRect(cx - 2, cy - r, 4, r * 2);
  } else {
    const r = T * (0.4 + k * 0.9);
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, `rgba(255,255,255,${1 - f.p})`);
    g.addColorStop(0.5, `rgba(120,220,255,${(1 - f.p) * 0.6})`);
    g.addColorStop(1, "rgba(90,200,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  }
}
function debris(p: Pane, f: Fx) {
  const { ctx, T } = p;
  const [x0, y0] = p.center(f.x, f.y);
  const [x1, y1] = p.center(f.x2 ?? f.x, f.y2 ?? f.y);
  const n = p.era === 8 ? 9 : 16;
  const hi = (f.lift ?? 0) * T;
  for (let i = 0; i < n; i++) {
    const d = hash(i, 1, 1) * 0.25;
    const u = clamp((f.p - d) / (1 - d * 1.2));
    const x = x0 + (x1 - x0) * u + (hash(i, 2, 2) - 0.5) * T * 0.5;
    const y = y0 + (y1 - y0) * u - Math.sin(Math.PI * u) * T * (1.2 + hash(i, 3, 3)) - T * 0.4 - hi * u;
    ctx.fillStyle = hash(i, 4, 4) > 0.5 ? PAL.storm.w.stone : PAL.storm.w.stone2;
    const s = p.era === 8 ? 2 : 2 + (hash(i, 5, 5) > 0.6 ? 1 : 0);
    ctx.fillRect(Math.round(x), Math.round(y), s, s);
  }
}
function wither(p: Pane, f: Fx, tm: number) {
  const { ctx, T } = p;
  const [cx, base] = p.center(f.x, f.y);
  const n = p.era === 8 ? 8 : 16;
  for (let i = 0; i < n; i++) {
    const a = tm * 4 + (i / n) * 6.28;
    const rise = ((tm * 0.8 + i / n) % 1) * T * 1.1;
    const rad = T * (0.55 - (rise / T) * 0.3);
    ctx.fillStyle = i % 2 ? "#8a7aa8" : "#d0c8e0";
    ctx.globalAlpha = p.era === 8 ? 1 : 0.5 + 0.5 * Math.sin(i + tm * 6);
    ctx.fillRect(Math.round(cx + Math.cos(a) * rad), Math.round(base - 4 - rise + Math.sin(a) * rad * 0.35), p.era === 8 ? 2 : 1, p.era === 8 ? 2 : 1);
  }
  ctx.globalAlpha = 1;
}
function charge(p: Pane, f: Fx, tm: number) {
  const { ctx, T } = p;
  const [cx, base] = p.center(f.x, f.y);
  for (let i = 0; i < 6; i++) {
    const a = tm * 8 + (i / 6) * 6.28;
    ctx.fillStyle = i % 2 ? "#ffffff" : "#7ae0ff";
    const r = T * 0.45 * (1 - f.p * 0.3);
    ctx.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(base - T * 0.5 + Math.sin(a) * r * 0.6), p.era === 8 ? 2 : 1, p.era === 8 ? 2 : 1);
  }
}

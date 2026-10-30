// The Thornwood's 8-bit and 16-bit effects, drawn by hand for each era: thorns rising to
// drag a piece under, vine carpets, the flytrap flower, the tree that grows through a
// piece, the heave of earth a priest travels in, bursts of leaves, flowers springing up
// and the ring of a slam. The 8-bit ones are flat, stepped and few-colored; the 16-bit ones
// shaded, curved and sparkling.
import type { Fx } from "../action";
import type { Pane } from "../fx2d";
import { PAL } from "../palettes";

const hash = (x: number, y = 0, k = 0) => {
  let h = (x * 374761393 + y * 668265263 + k * 2147483647) | 0;
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const ease = (v: number) => v * v * (3 - 2 * v);
const colors = (f: Fx) => (f.pal ?? PAL.thorn.w) as Record<string, string>;
const px = (p: Pane, x: number, y: number, c: string, s = 1, a = 1) => {
  p.ctx.globalAlpha = a;
  p.ctx.fillStyle = c;
  p.ctx.fillRect(Math.round(x), Math.round(y), s, s);
  p.ctx.globalAlpha = 1;
};

/** Draws one of the Thornwood's effects; false for a kind that is not theirs. */
export function thornFx2d(p: Pane, f: Fx, tm: number): boolean {
  switch (f.kind) {
    case "thorns":
      thorns(p, f, tm);
      return true;
    case "vines":
      vines(p, f, tm);
      return true;
    case "trap":
      trap(p, f, tm);
      return true;
    case "tree":
      tree(p, f);
      return true;
    case "mound":
      mound(p, f, tm);
      return true;
    case "leaves":
      leaves(p, f);
      return true;
    case "flowers":
      flowers(p, f);
      return true;
    case "shock":
      shock(p, f);
      return true;
    default:
      return false;
  }
}

/** Thorny tendrils burst out of the ground round the victim and, as they pull it under, shrink back into the earth. */
function thorns(p: Pane, f: Fx, tm: number) {
  const { ctx, T } = p;
  const c = colors(f);
  const [cx, base] = p.center(f.x, f.y);
  const up = ease(clamp(f.p / 0.35)) * (1 - ease(clamp((f.p - 0.62) / 0.38)) * 0.9);
  if (up < 0.03) return;
  const n = p.era === 8 ? 5 : 8;
  const step = Math.floor(tm * (p.era === 8 ? 8 : 16));
  // the churned earth at their feet
  ctx.fillStyle = "#2a1c12";
  const rx = Math.round(T * 0.5 * Math.min(1, up * 1.5));
  for (let y = -2; y <= 2; y++) ctx.fillRect(cx - Math.round(rx * Math.sqrt(1 - (y / 2.4) ** 2)), base - 3 + y, Math.round(rx * Math.sqrt(1 - (y / 2.4) ** 2)) * 2, 1);
  for (let i = 0; i < n; i++) {
    const off = (i - (n - 1) / 2) * T * 0.17;
    const h = T * 1.15 * up * (0.65 + 0.35 * hash(i, 1));
    const lean = (hash(i, 2) - 0.5) * T * 0.5 + Math.sin(tm * 5 + i) * 1.2;
    const segs = 7;
    const pts: [number, number][] = [];
    for (let s = 0; s <= segs; s++) {
      const u = s / segs;
      pts.push([cx + off + lean * u * u + Math.sin(u * 5 + i + step * 0.3) * 1.4, base - 3 - h * u]);
    }
    pts.forEach(([x, y], s) => {
      const w = Math.max(1, Math.round((p.era === 8 ? 2 : 3) * (1 - s / (segs + 1))));
      ctx.fillStyle = s % 2 ? c.bark2 : c.leaf2;
      ctx.fillRect(Math.round(x - w / 2), Math.round(y), w, p.era === 8 ? 3 : 2);
      // a thorn pointing out every other joint
      if (s % 2 === 1 && s < segs) px(p, x + (i % 2 ? 2 : -3), y + 1, c.thorn, p.era === 8 ? 2 : 1);
    });
    const [tx, ty] = pts[segs];
    px(p, tx, ty - 1, c.thorn, p.era === 8 ? 2 : 1);
  }
}

/** Two thorny vines weaving along the board from (x, y) to (x2, y2), blossoms opening along them. */
function vines(p: Pane, f: Fx, tm: number) {
  const { T } = p;
  const c = colors(f);
  const x2 = f.x2 ?? f.x;
  const y2 = f.y2 ?? f.y;
  const dx = x2 - f.x;
  const dy = y2 - f.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const n = Math.round(len * (p.era === 8 ? 5 : 9));
  const shown = Math.floor(n * clamp(f.p));
  for (const side of [-1, 1]) {
    for (let i = 0; i < shown; i++) {
      const s = i / n;
      const w = Math.sin(s * 14 + side * 1.6 + tm * 2) * 0.28 + side * 0.12;
      const [x, y] = p.center(f.x + dx * s + nx * w, f.y + dy * s + ny * w);
      px(p, x, y - 1, i % 2 ? c.leaf2 : c.leaf, p.era === 8 ? 2 : 1);
      if (p.era === 16) px(p, x, y - 2, c.leaf, 1);
      if (i % (p.era === 8 ? 5 : 4) === 2) px(p, x + 1, y - 3, c.thorn, p.era === 8 ? 2 : 1);
      // a bloom opening every so often
      if (i % 6 === 3) {
        px(p, x - 1, y - 3, i % 12 === 3 ? c.petal : c.accent, p.era === 8 ? 3 : 2);
        if (p.era === 16) px(p, x, y - 2, c.glow, 1);
      }
    }
  }
  void T;
}

/** A flytrap flower rising, opening its jaws, snapping shut and shuddering, then sinking back. */
function trap(p: Pane, f: Fx, tm: number) {
  const { ctx, T } = p;
  const c = colors(f);
  const [cx, base] = p.center(f.x, f.y);
  const rise = ease(clamp(f.p / 0.3)) * (1 - ease(clamp((f.p - 0.85) / 0.15)));
  if (rise < 0.03) return;
  const open = 1 - ease(clamp((f.p - 0.38) / 0.12));
  const shake = f.p > 0.5 && f.p < 0.85 ? Math.sin(tm * 40) * 1.2 : 0;
  const stemH = T * 0.5 * rise;
  const jawH = T * 0.95 * rise;
  const hx = cx + shake;
  // the stalk
  ctx.fillStyle = c.leaf2;
  ctx.fillRect(Math.round(cx - 2), Math.round(base - 3 - stemH), 4, Math.round(stemH));
  // two jaws hinged at the top of the stalk, tilted open by `open`, toothed along their edges
  for (const side of [-1, 1]) {
    const a = side * (0.15 + open * 0.95);
    const pivot: [number, number] = [hx, base - 3 - stemH];
    const pts: [number, number][] = [];
    const L = jawH;
    const wd = T * 0.38;
    const pt = (w: number, l: number): [number, number] => [pivot[0] + Math.sin(a) * l + Math.cos(a) * w, pivot[1] - Math.cos(a) * l + Math.sin(a) * w];
    // the jaw as a leaf: out from the hinge, wide in the middle, pointed at the tip
    pts.push(pt(0, 0), pt(side * wd, L * 0.35), pt(side * wd * 0.5, L * 0.8), pt(0, L), pt(-side * wd * 0.2, L * 0.5));
    ctx.fillStyle = side < 0 ? c.leaf2 : c.leaf;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(Math.round(x), Math.round(y)) : ctx.moveTo(Math.round(x), Math.round(y))));
    ctx.closePath();
    ctx.fill();
    // the inner face red, the teeth pale
    ctx.fillStyle = p.era === 8 ? "#c82010" : c.accent;
    ctx.beginPath();
    [pts[0], pts[4], pts[3], pts[2]].forEach(([x, y], i) => (i ? ctx.lineTo(Math.round(x), Math.round(y)) : ctx.moveTo(Math.round(x), Math.round(y))));
    ctx.closePath();
    ctx.fill();
    for (let i = 1; i <= 4; i++) {
      const u = i / 5;
      const tx = pts[4][0] + (pts[3][0] - pts[4][0]) * u;
      const ty = pts[4][1] + (pts[3][1] - pts[4][1]) * u;
      px(p, tx, ty, c.thorn, p.era === 8 ? 2 : 1);
    }
  }
  if (p.era === 16 && f.p > 0.5 && f.p < 0.85)
    for (let i = 0; i < 4; i++) px(p, hx + (hash(i, Math.floor(tm * 12)) - 0.5) * T * 0.6, base - 3 - stemH - hash(i, 3) * T * 0.8, i % 2 ? c.glow : c.petal, 1);
}

/** A tree growing up through the square: trunk, boughs and a leafy crown, then thinning as it fades. */
function tree(p: Pane, f: Fx) {
  const { ctx, T } = p;
  const c = colors(f);
  const [cx, base] = p.center(f.x, f.y);
  const grow = ease(clamp(f.p / 0.45));
  const gone = ease(clamp((f.p - 0.85) / 0.15));
  if (grow < 0.03) return;
  const H = T * 2.1 * grow;
  const w = Math.max(2, Math.round(T * 0.2 * (0.6 + 0.4 * grow)));
  ctx.globalAlpha = 1 - gone;
  ctx.fillStyle = c.bark2;
  ctx.fillRect(Math.round(cx - w / 2), Math.round(base - 3 - H), w, Math.round(H));
  ctx.fillStyle = c.bark;
  ctx.fillRect(Math.round(cx - w / 2), Math.round(base - 3 - H), Math.max(1, Math.round(w * 0.4)), Math.round(H));
  // roots
  ctx.fillStyle = c.bark2;
  ctx.fillRect(Math.round(cx - w), Math.round(base - 4), w * 2, 2);
  const crown = ease(clamp((f.p - 0.3) / 0.35));
  if (crown > 0.03) {
    const r = T * 0.62 * crown;
    const top = base - 3 - H;
    for (const [dx, dy, k] of [
      [0, -0.2, 1],
      [-0.55, 0.2, 0.75],
      [0.55, 0.2, 0.75],
      [0, 0.55, 0.65],
    ] as const) {
      const rr = Math.max(1, Math.round(r * k));
      ctx.fillStyle = dy > 0 ? c.leaf2 : c.leaf;
      ctx.beginPath();
      ctx.ellipse(Math.round(cx + dx * r), Math.round(top + dy * r), rr, Math.round(rr * 0.85), 0, 0, Math.PI * 2);
      ctx.fill();
      if (p.era === 16) {
        ctx.fillStyle = c.glow;
        ctx.fillRect(Math.round(cx + dx * r - rr * 0.3), Math.round(top + dy * r - rr * 0.4), 2, 1);
      }
    }
  }
  ctx.globalAlpha = 1;
}

/** The heave of earth a priest runs under the board: a travelling mound, dirt kicked up, shoots left behind. */
function mound(p: Pane, f: Fx, tm: number) {
  const { ctx, T } = p;
  const c = colors(f);
  const x2 = f.x2 ?? f.x;
  const y2 = f.y2 ?? f.y;
  const s = clamp(f.p);
  const bx = f.x + (x2 - f.x) * s;
  const by = f.y + (y2 - f.y) * s;
  // sprouts along the way travelled
  const n = Math.floor(s * 14);
  for (let i = 0; i < n; i++) {
    const u = (i / 14) * 0.98;
    const [x, y] = p.center(f.x + (x2 - f.x) * u + (hash(i, 1) - 0.5) * 0.3, f.y + (y2 - f.y) * u + (hash(i, 2) - 0.5) * 0.2);
    px(p, x, y - 3, c.leaf, 1);
    px(p, x, y - 4, c.leaf2, 1);
    if (i % 3 === 0) px(p, x + 1, y - 5, c.petal, 1);
  }
  const [mx, my] = p.center(bx, by);
  const rx = Math.round(T * 0.4);
  const ry = Math.round(T * 0.22);
  ctx.fillStyle = "#3a281a";
  for (let y = -ry; y <= 0; y++) {
    const w = Math.round(rx * Math.sqrt(1 - (y / ry) ** 2));
    ctx.fillRect(mx - w, my - 3 + y, w * 2, 1);
  }
  ctx.fillStyle = "#5a4630";
  for (let y = -ry; y <= -ry * 0.4; y++) {
    const w = Math.round(rx * 0.6 * Math.sqrt(1 - (y / ry) ** 2));
    ctx.fillRect(mx - w - 2, my - 3 + y, w * 2, 1);
  }
  const m = p.era === 8 ? 5 : 9;
  for (let i = 0; i < m; i++) {
    const a = hash(i, Math.floor(tm * 14)) * 6.28;
    px(p, mx + Math.cos(a) * rx * 1.1, my - 4 - Math.abs(Math.sin(a)) * T * 0.5, i % 2 ? "#6a5238" : "#4a3524", p.era === 8 ? 2 : 1);
  }
}

/** Leaves thrown up from a point (lift squares above the ground), fluttering down as they fade. */
function leaves(p: Pane, f: Fx) {
  const { T } = p;
  const c = colors(f);
  const [cx, base] = p.center(f.x, f.y);
  const n = p.era === 8 ? 12 : 22;
  const lift = (f.lift ?? 0.4) * T;
  for (let i = 0; i < n; i++) {
    const a = hash(i, 1) * 6.28;
    const sp = (0.5 + hash(i, 2)) * T * 0.9;
    const u = f.p;
    const x = cx + Math.cos(a) * sp * u + Math.sin(u * 9 + i) * 2;
    const y = base - lift - Math.abs(Math.sin(a)) * sp * 0.9 * u + u * u * T * (0.6 + hash(i, 3));
    const col = [c.leaf, c.leaf2, c.antler, c.bark][i % 4];
    const fade = 1 - clamp((u - 0.7) / 0.3);
    if (fade <= 0) continue;
    if (p.era === 8) px(p, x, y, col, 2);
    else {
      px(p, x, y, col, 2, fade);
      px(p, x + 1, y + 1, col, 1, fade);
    }
  }
}

/** Blossoms popping up round a point on the ground. */
function flowers(p: Pane, f: Fx) {
  const { T } = p;
  const c = colors(f);
  const [cx, base] = p.center(f.x, f.y);
  const n = p.era === 8 ? 5 : 8;
  const grow = ease(clamp(f.p / 0.5));
  const fade = 1 - ease(clamp((f.p - 0.8) / 0.2));
  for (let i = 0; i < n; i++) {
    const x = cx + (hash(i, 1) - 0.5) * T * 1.3;
    const y = base - 3 - (hash(i, 2) - 0.2) * T * 0.35;
    const h = Math.max(1, Math.round((2 + hash(i, 3) * 2) * grow));
    px(p, x, y - h, c.leaf2, 1, fade);
    px(p, x - 1, y - h - 2, [c.petal, c.accent, c.glow][i % 3], p.era === 8 ? 3 : 2, fade);
    if (p.era === 16) px(p, x, y - h - 1, "#fff6c8", 1, fade);
  }
}

/** The ring a slam throws out along the ground, with dust ticks. */
function shock(p: Pane, f: Fx) {
  const { ctx, T } = p;
  const c = colors(f);
  const [cx, base] = p.center(f.x, f.y);
  const k = ease(f.p);
  const rx = Math.round(T * (0.3 + 1.5 * k));
  const ry = Math.max(2, Math.round(rx * 0.42));
  const fade = 1 - f.p;
  ctx.strokeStyle = p.era === 8 ? "#e8e4f0" : c.leaf;
  ctx.globalAlpha = p.era === 8 ? 1 : fade;
  ctx.lineWidth = p.era === 8 ? 2 : 2 + (1 - k) * 2;
  if (p.era === 8 && f.p > 0.75) ctx.globalAlpha = 0;
  ctx.beginPath();
  ctx.ellipse(cx, base - 3, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 6.28;
    px(p, cx + Math.cos(a) * rx * 0.95, base - 3 + Math.sin(a) * ry * 0.95 - f.p * 6 * hash(i, 1), "#d8d0c0", p.era === 8 ? 2 : 1, fade);
  }
}

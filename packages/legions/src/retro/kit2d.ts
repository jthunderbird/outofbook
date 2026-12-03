// Pixel sprite kit for the 8-bit and 16-bit eras: shapes are filled into a small
// grid, shaded either flat (8-bit) or smoothly with ordered dither (16-bit), then
// outlined. Shape and ramp helpers follow the Epoch Drifters sprite code
// (packages/legions/src/pixel/sprites.ts), with the size as a parameter.

export type Mask = Uint8Array;

function hsl(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, s, l];
}
function css(h: number, s: number, l: number) {
  return `hsl(${Math.round((h + 360) % 360)} ${Math.round(Math.max(0, Math.min(1, s)) * 100)}% ${Math.round(Math.max(0, Math.min(1, l)) * 100)}%)`;
}
/** Tones from light to dark around one color; highlights drift warm and shadows toward violet, as 16-bit palettes do. */
export function tones(hex: string, n = 5): string[] {
  const [h, s, l] = hsl(hex);
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0 : i / (n - 1) - 0.5; // -0.5 light .. +0.5 dark
    out.push(css(h + t * -26, s * (1 - Math.abs(t) * 0.25), Math.max(0.05, Math.min(0.95, l - t * 0.5))));
  }
  return out;
}
export function darken(hex: string, k: number) {
  const [h, s, l] = hsl(hex);
  return css(h - 10, s, l * k);
}

const BAYER = [0, 2, 3, 1];

export class Sprite {
  readonly px: (string | null)[];
  constructor(readonly w: number) {
    this.px = new Array(w * w).fill(null);
  }
  private empty = (): Mask => new Uint8Array(this.w * this.w);
  rect(x0: number, y0: number, x1: number, y1: number): Mask {
    const m = this.empty();
    for (let y = Math.max(0, Math.round(y0)); y <= Math.min(this.w - 1, Math.round(y1)); y++)
      for (let x = Math.max(0, Math.round(x0)); x <= Math.min(this.w - 1, Math.round(x1)); x++) m[y * this.w + x] = 1;
    return m;
  }
  ell(cx: number, cy: number, rx: number, ry: number): Mask {
    const m = this.empty();
    for (let y = 0; y < this.w; y++) for (let x = 0; x < this.w; x++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) m[y * this.w + x] = 1;
    return m;
  }
  poly(pts: [number, number][]): Mask {
    const m = this.empty();
    for (let y = 0; y < this.w; y++)
      for (let x = 0; x < this.w; x++) {
        let inside = false;
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
          const [xi, yi] = pts[i];
          const [xj, yj] = pts[j];
          if (yi > y + 0.5 !== yj > y + 0.5 && x + 0.5 < ((xj - xi) * (y + 0.5 - yi)) / (yj - yi) + xi) inside = !inside;
        }
        if (inside) m[y * this.w + x] = 1;
      }
    return m;
  }
  /** A thick line as a polygon. */
  line(x0: number, y0: number, x1: number, y1: number, r = 0.6): Mask {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const d = Math.hypot(dx, dy) || 1;
    const nx = (-dy / d) * r;
    const ny = (dx / d) * r;
    return this.poly([
      [x0 + nx, y0 + ny],
      [x1 + nx, y1 + ny],
      [x1 - nx, y1 - ny],
      [x0 - nx, y0 - ny],
    ]);
  }
  or(...ms: Mask[]): Mask {
    const m = this.empty();
    for (const a of ms) for (let i = 0; i < m.length; i++) if (a[i]) m[i] = 1;
    return m;
  }
  and(a: Mask, b: Mask): Mask {
    const m = this.empty();
    for (let i = 0; i < m.length; i++) m[i] = a[i] && b[i] ? 1 : 0;
    return m;
  }
  not(a: Mask, b: Mask): Mask {
    const m = this.empty();
    for (let i = 0; i < m.length; i++) m[i] = a[i] && !b[i] ? 1 : 0;
    return m;
  }

  /** Flat fill: one color, no shading (8-bit). */
  flat(m: Mask, color: string) {
    for (let i = 0; i < m.length; i++) if (m[i]) this.px[i] = color;
  }
  /** 8-bit rim: the lower right edge of a shape one tone darker. */
  rim(m: Mask, color: string, shade: string) {
    const w = this.w;
    for (let y = 0; y < w; y++)
      for (let x = 0; x < w; x++) {
        if (!m[y * w + x]) continue;
        const dn = x < w - 1 && y < w - 1 && m[(y + 1) * w + x + 1];
        this.px[y * w + x] = dn ? color : shade;
      }
  }
  /**
   * 16-bit shading: light falls from the upper left; the shape's own roundness
   * (a blur of its mask) decides the tone, and the steps between tones are dithered.
   */
  smooth(m: Mask, ramp: string[], o: { light?: [number, number]; round?: number; dither?: boolean; bias?: number } = {}) {
    const w = this.w;
    const [lx, ly] = o.light ?? [-0.55, -0.83];
    const r = o.round ?? 2;
    const blur = new Float32Array(w * w);
    for (let y = 0; y < w; y++)
      for (let x = 0; x < w; x++) {
        let s = 0;
        let n = 0;
        for (let j = -r; j <= r; j++)
          for (let i = -r; i <= r; i++) {
            const xx = x + i;
            const yy = y + j;
            n++;
            if (xx >= 0 && yy >= 0 && xx < w && yy < w && m[yy * w + xx]) s++;
          }
        blur[y * w + x] = s / n;
      }
    const at = (x: number, y: number) => blur[Math.max(0, Math.min(w - 1, y)) * w + Math.max(0, Math.min(w - 1, x))];
    const last = ramp.length - 1;
    for (let y = 0; y < w; y++)
      for (let x = 0; x < w; x++) {
        if (!m[y * w + x]) continue;
        const gx = at(x + 1, y) - at(x - 1, y);
        const gy = at(x, y + 1) - at(x, y - 1);
        // the gradient points into the shape; a pixel whose inward side faces away from the light is lit
        const lit = gx * -lx + gy * -ly;
        const depth = at(x, y);
        let t = 0.42 + (o.bias ?? 0) + lit * 1.5 + (1 - depth) * 0.25 + (y / w - 0.5) * 0.1;
        t = Math.max(0, Math.min(1, t));
        const d = o.dither === false ? 0 : (BAYER[(y & 1) * 2 + (x & 1)] / 4 - 0.375) * (1 / last);
        const i = Math.max(0, Math.min(last, Math.round(t * last + d * last)));
        this.px[y * w + x] = ramp[i];
      }
  }
  /** Turns the whole picture by `theta` (nearest pixel) about a pivot, as a figure falling over. */
  rotate(theta: number, pivotX: number, pivotY: number) {
    const w = this.w;
    const c = Math.cos(theta);
    const s = Math.sin(theta);
    const src = this.px.slice();
    this.px.fill(null);
    for (let y = 0; y < w; y++)
      for (let x = 0; x < w; x++) {
        const dx = x + 0.5 - pivotX;
        const dy = y + 0.5 - pivotY;
        // the inverse of the rotation that takes an upright point (0,-1) to (sin, -cos)
        const sx = Math.round(pivotX + dx * c + dy * s - 0.5);
        const sy = Math.round(pivotY - dx * s + dy * c - 0.5);
        if (sx >= 0 && sy >= 0 && sx < w && sy < w) this.px[y * w + x] = src[sy * w + sx];
      }
  }
  /** Squashes the picture toward a baseline (a horse lying down). */
  squash(kx: number, ky: number, pivotX: number, baseY: number) {
    const w = this.w;
    const src = this.px.slice();
    this.px.fill(null);
    for (let y = 0; y < w; y++)
      for (let x = 0; x < w; x++) {
        const sx = Math.round(pivotX + (x + 0.5 - pivotX) / kx - 0.5);
        const sy = Math.round(baseY + (y + 0.5 - baseY) / ky - 0.5);
        if (sx >= 0 && sy >= 0 && sx < w && sy < w) this.px[y * w + x] = src[sy * w + sx];
      }
  }
  dot(x: number, y: number, c: string) {
    x = Math.round(x);
    y = Math.round(y);
    if (x >= 0 && y >= 0 && x < this.w && y < this.w) this.px[y * this.w + x] = c;
  }
  /** Draws the finished sprite; the outline is black (8-bit) or each edge's own color darkened (16-bit "sel-out"). */
  render(outline: string | "sel", ctx: CanvasRenderingContext2D, ox: number, oy: number) {
    const w = this.w;
    const at = (x: number, y: number) => (x >= 0 && y >= 0 && x < w && y < w ? this.px[y * w + x] : null);
    for (let y = 0; y < w; y++)
      for (let x = 0; x < w; x++) {
        const v = this.px[y * w + x];
        if (v) ctx.fillStyle = v;
        else {
          const nb = [at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)].filter(Boolean) as string[];
          if (!nb.length) continue;
          ctx.fillStyle = outline === "sel" ? darken(nb[nb.length - 1], 0.32) : outline;
        }
        ctx.fillRect(ox + x, oy + y, 1, 1);
      }
  }
}

/** Dark ellipse under a figure. */
export function shadow(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, a = 0.35) {
  ctx.fillStyle = `rgba(0,0,0,${a})`;
  for (let y = -ry; y <= ry; y++) {
    const half = Math.round(rx * Math.sqrt(1 - (y / ry) ** 2));
    ctx.fillRect(cx - half, cy + y, half * 2, 1);
  }
}

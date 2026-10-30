// The 8-bit and 16-bit stages: pixel sprites on a tile board, with each action's
// effects drawn by hand for the era. The 8-bit effects use a few flat colors and
// stepped frames (a square-ringed portal, three-color flames, a white zigzag
// bolt); the 16-bit ones use layered rings, gradients and dithered glow (a
// swirling multicolored gate, flames with sparks, a glowing branching bolt).
import { Sprite, shadow } from "@outofbook/legions/retro/kit2d";
import { PORTAL, type Actor, type Anim, type Frame, type Fx } from "@outofbook/legions/retro/action";
import { PAL, type Pal, type Role, type Side } from "@outofbook/legions/retro/palettes";
import { CYCLE, FRAMES, drawSprite } from "@outofbook/legions/retro/sprites";
import { fxBack, fxFront, type Pane } from "@outofbook/legions/retro/fx2d";

const hash = (x: number, y = 0, k = 0) => {
  let h = (x * 374761393 + y * 668265263 + k * 2147483647) | 0;
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const ease = (v: number) => v * v * (3 - 2 * v);
const shade = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v * k)));
  return `rgb(${c((n >> 16) & 255)} ${c((n >> 8) & 255)} ${c(n & 255)})`;
};

export type PixelEra = 8 | 16;
interface Cfg {
  tile: number;
  size: number;
  feet: number;
  native: [number, number];
  origin: [number, number];
  outline: string;
}
const CFG: Record<PixelEra, Cfg> = {
  8: { tile: 24, size: 16, feet: 17, native: [200, 120], origin: [28, 12], outline: "#101018" },
  16: { tile: 36, size: 32, feet: 34, native: [250, 172], origin: [17, 14], outline: "sel" },
};

interface Px {
  x: number;
  y: number;
  r: number;
  g: number;
  b: number;
}

export class PixelStage {
  readonly canvas = document.createElement("canvas");
  private ctx = this.canvas.getContext("2d")!;
  private cfg: Cfg;
  private sprites = new Map<string, HTMLCanvasElement>();
  private pixels = new Map<string, Px[]>();
  private cols = 6;
  private rows = 4;
  constructor(
    readonly era: PixelEra,
    readonly layout: "stage" | "strip" = "stage",
  ) {
    this.cfg =
      layout === "stage"
        ? CFG[era]
        : { ...CFG[era], native: era === 8 ? ([320, 70] as [number, number]) : ([470, 104] as [number, number]), origin: era === 8 ? ([16, 20] as [number, number]) : ([19, 24] as [number, number]) };
    if (layout === "strip") {
      this.cols = 12;
      this.rows = 1;
    }
    this.canvas.width = this.cfg.native[0];
    this.canvas.height = this.cfg.native[1];
    this.canvas.className = "px";
  }
  private sprite(role: Role, side: Side, anim: Anim, f: number) {
    const key = `${role}${side}${anim}${f}`;
    let c = this.sprites.get(key);
    if (!c) {
      const s = new Sprite(this.cfg.size);
      drawSprite(this.era, role, PAL.storm[side] as Pal, anim, f, s);
      c = document.createElement("canvas");
      c.width = c.height = this.cfg.size;
      s.render(this.cfg.outline, c.getContext("2d")!, 0, 0);
      this.sprites.set(key, c);
    }
    return c;
  }
  private pix(role: Role, side: Side, anim: Anim, f: number) {
    const key = `${role}${side}${anim}${f}`;
    let list = this.pixels.get(key);
    if (!list) {
      const c = this.sprite(role, side, anim, f);
      const d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
      list = [];
      for (let y = 0; y < c.height; y++)
        for (let x = 0; x < c.width; x++) {
          const o = (y * c.width + x) * 4;
          if (d[o + 3] > 128) list.push({ x, y, r: d[o], g: d[o + 1], b: d[o + 2] });
        }
      this.pixels.set(key, list);
    }
    return list;
  }

  /** Every frame of every animation of a piece, for checking the sheet. */
  sheet(role: Role, side: Side) {
    const rows = (["idle", "walk", "attack", "cast", "hit", "die", "win"] as Anim[]).filter((a) => {
      const probe = this.sprite(role, side, a, 0);
      return a === "idle" || probe !== this.sprite(role, side, "idle", 0);
    });
    const size = this.cfg.size;
    const out = document.createElement("canvas");
    out.width = size * 7;
    out.height = size * rows.length;
    const g = out.getContext("2d")!;
    g.fillStyle = "#6a7498";
    g.fillRect(0, 0, out.width, out.height);
    rows.forEach((a, r) => {
      for (let f = 0; f < FRAMES[this.era][a]; f++) g.drawImage(this.sprite(role, side, a, f), f * size, r * size);
    });
    return out;
  }

  private bg() {
    const { ctx } = this;
    const [w, h] = this.cfg.native;
    const [bx, by] = this.cfg.origin;
    const T = this.cfg.tile;
    ctx.fillStyle = this.era === 8 ? "#08060f" : "#0b0f22";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = this.era === 8 ? "#e8e4f0" : "#c9b27a";
    ctx.fillRect(bx - 3, by - 3, T * this.cols + 6, T * this.rows + 6);
    ctx.fillStyle = this.era === 8 ? "#08060f" : "#6b5530";
    ctx.fillRect(bx - 2, by - 2, T * this.cols + 4, T * this.rows + 4);
    for (let r = 0; r < this.rows; r++)
      for (let i = 0; i < this.cols; i++) {
        const x = bx + i * T;
        const y = by + r * T;
        const alt = (i + r) % 2 === 0;
        const base = PAL.storm.w[alt ? "floor" : "floor2"];
        ctx.fillStyle = base;
        ctx.fillRect(x, y, T, T);
        if (this.era === 8) {
          ctx.fillStyle = shade(base, 0.7);
          ctx.fillRect(x, y + T - 1, T, 1);
          ctx.fillRect(x + T - 1, y, 1, T);
        } else {
          for (let yy = 0; yy < T; yy++)
            for (let xx = 0; xx < T; xx++) {
              const q = hash(xx + i * 40, yy + r * 40, alt ? 1 : 2);
              if (q < 0.1 || q > 0.94) {
                ctx.fillStyle = shade(base, q < 0.1 ? 0.86 : 1.14);
                ctx.fillRect(x + xx, y + yy, 1, 1);
              }
            }
          ctx.fillStyle = shade(base, 1.22);
          ctx.fillRect(x, y, T, 1);
          ctx.fillRect(x, y, 1, T);
          ctx.fillStyle = shade(base, 0.6);
          ctx.fillRect(x, y + T - 1, T, 1);
          ctx.fillRect(x + T - 1, y, 1, T);
        }
      }
  }

  /** Where an actor's sprite top-left lands on the canvas. */
  private spot(a: Actor) {
    const { tile: T, size, feet, origin } = this.cfg;
    return [Math.round(origin[0] + a.x * T + (T - size) / 2 + a.shake * T), Math.round(origin[1] + a.y * T + T - feet - a.lift * T)] as const;
  }

  private drawActor(a: Actor, role: Role, side: Side, tm: number) {
    if (a.mode === "hidden") return;
    const { ctx } = this;
    const { tile: T, size } = this.cfg;
    const n = FRAMES[this.era][a.anim];
    const fi =
      a.anim === "walk"
        ? Math.floor(tm * n * CYCLE[role]) % n
        : a.anim === "idle"
          ? Math.floor((tm * n) / 2.6) % n
          : a.anim === "attack" || a.anim === "cast"
            ? Math.min(n - 1, Math.floor(a.ap * n))
            : Math.min(n - 1, Math.round(a.ap * (n - 1)));
    const spr = this.sprite(role, side, a.anim, fi);
    const [px, py0] = this.spot(a);
    const py = a.mode === "sink" ? py0 + a.p * size * 0.95 : py0;
    const footX = px + size / 2;
    if (a.lift > 0.02 || a.mode === "normal")
      shadow(ctx, footX, this.cfg.origin[1] + a.y * T + T - 2, Math.round(size * 0.3 * (1 - Math.min(0.5, a.lift * 0.4))), Math.max(1, Math.round(size / 12)), 0.4);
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
    const list = this.pix(role, side, a.anim, fi);
    const p = a.p;
    const bobTilt = Math.round(a.tilt * 4); // a lean is a one or two pixel shear
    switch (a.mode) {
      case "emerge": {
        // dropping out of a portal above: only what is below the portal's plane shows
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, Math.round(this.cfg.origin[1] + a.y * T + T - PORTAL * T), this.cfg.native[0], this.cfg.native[1]);
        ctx.clip();
        draw(px, py, size, size);
        ctx.restore();
        break;
      }
      case "sink": {
        // dropping through a portal on the ground: only what is above the floor shows
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, this.cfg.native[0], py0 + this.cfg.feet - 3);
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
          px1(px + v.x + fx, py + v.y + fy, v.r, v.g, v.b, 1 - ease(clamp((q - 0.7) / 0.3)));
        });
        break;
      }
      case "burn": {
        // flames climb the figure; what burns turns to embers and ash and lifts away
        const front = size * (1.15 - 1.3 * p);
        const ember = this.era === 8 ? ["#ffffff", "#ffd23a", "#ff7a1a", "#c82010"] : ["#fff4b0", "#ffd23a", "#ff7a1a", "#c82010", "#401010"];
        list.forEach((v, i) => {
          if (v.y > front) {
            const hh = hash(i, Math.floor(p * 14), 3);
            if (hh < (p - 0.55) * 1.8) return;
            const c = ember[Math.min(ember.length - 1, Math.floor(hash(i, Math.floor(p * 12), 9) * (p > 0.8 ? ember.length : 3)))];
            const n = parseInt(c.slice(1), 16);
            px1(px + v.x, py + v.y - Math.max(0, p - 0.6) * 8 * hash(i, 5, 5), (n >> 16) & 255, (n >> 8) & 255, n & 255);
          } else px1(px + v.x + a.shake * T, py + v.y, v.r, v.g, v.b);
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
          px1(px + v.x + Math.max(0, p - 0.6) * hash(i, 4, 4) * 8, ry - Math.max(0, p - 0.6) * hash(i, 6, 6) * 6, v.r + (g * 0.7 - v.r) * k, v.g + (g * 0.7 - v.g) * k, v.b + (g * 0.75 - v.b) * k);
        });
        break;
      }
    }
  }

  // ---- effects: each era draws its own (fx2d.ts)
  private pane(): Pane {
    const { tile: T, origin, native } = this.cfg;
    return {
      ctx: this.ctx,
      era: this.era,
      T,
      w: native[0],
      h: native[1],
      top: origin[1] - 6,
      center: (x, y) => [origin[0] + x * T + T / 2, origin[1] + y * T + T] as const,
    };
  }
  private fxBack(f: Fx, tm: number) {
    fxBack(this.pane(), f, tm);
  }
  private fxFront(f: Fx, tm: number) {
    fxFront(this.pane(), f, tm);
  }

  /** The armies in file: the light side on the left facing right, the dark side on the right facing left. */
  renderStrip(tm: number) {
    this.bg();
    const roles: Role[] = ["k", "q", "b", "n", "r", "p"];
    const order: [Role, Side][] = [...roles.map((r) => [r, "w"] as [Role, Side]), ...[...roles].reverse().map((r) => [r, "b"] as [Role, Side])];
    order.forEach(([role, side], i) =>
      this.drawActor({ x: i, y: 0, lift: role === "k" ? 0.12 : 0, tilt: 0, face: side === "w" ? 1 : -1, shake: 0, mode: "normal", p: 0, anim: "idle", ap: 0, sc: 1 }, role, side, tm + i * 0.13),
    );
  }

  render(fr: Frame, role: Role, tm: number) {
    this.bg();
    fr.fx.forEach((f) => this.fxBack(f, tm));
    const draws: { y: number; run: () => void }[] = [{ y: fr.mover.y, run: () => this.drawActor(fr.mover, role, "w", tm) }];
    if (fr.victim) {
      const v = fr.victim;
      draws.push({ y: v.y, run: () => this.drawActor(v, "p", "b", tm) });
    }
    draws.sort((a, b) => a.y - b.y).forEach((d) => d.run());
    fr.fx.forEach((f) => this.fxFront(f, tm));
  }
}

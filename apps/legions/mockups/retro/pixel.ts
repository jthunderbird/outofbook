// The 8-bit and 16-bit stages: pixel sprites on a tile board, with each action's
// effects drawn by hand for the era. The 8-bit effects use a few flat colors and
// stepped frames (a square-ringed portal, three-color flames, a white zigzag
// bolt); the 16-bit ones use layered rings, gradients and dithered glow (a
// swirling multicolored gate, flames with sparks, a glowing branching bolt).
import { shadow } from "@outofbook/legions/retro/kit2d";
import { type Actor, type Anim, type Frame, type Fx } from "@outofbook/legions/retro/action";
import { type Role, type Side } from "@outofbook/legions/retro/palettes";
import { FRAMES } from "@outofbook/legions/retro/sprites";
import { cellOf, drawCell, spriteFrame } from "@outofbook/legions/retro/cards";
import type { RetroKit } from "@outofbook/legions/retro/kit";
import { fxBack, fxFront, type Pane } from "@outofbook/legions/retro/fx2d";

const hash = (x: number, y = 0, k = 0) => {
  let h = (x * 374761393 + y * 668265263 + k * 2147483647) | 0;
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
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
    private kit: RetroKit,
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
  /** Every frame of every animation of a piece, for checking the sheet. */
  sheet(role: Role, side: Side) {
    const rows = (["idle", "walk", "attack", "cast", "hit", "die", "win"] as Anim[]).filter((a) => {
      const probe = spriteFrame(this.kit, this.era, role, side, a, 0);
      return a === "idle" || probe !== spriteFrame(this.kit, this.era, role, side, "idle", 0);
    });
    const size = this.cfg.size;
    const out = document.createElement("canvas");
    out.width = size * 7;
    out.height = size * rows.length;
    const g = out.getContext("2d")!;
    g.fillStyle = "#6a7498";
    g.fillRect(0, 0, out.width, out.height);
    rows.forEach((a, r) => {
      for (let f = 0; f < FRAMES[this.era][a]; f++) g.drawImage(spriteFrame(this.kit, this.era, role, side, a, f), f * size, r * size);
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
        const base = this.kit.pal.w[alt ? "floor" : "floor2"];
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

  private cell = document.createElement("canvas");
  private drawActor(a: Actor, role: Role, side: Side, tm: number) {
    if (a.mode === "hidden") return;
    const { ctx } = this;
    const { tile: T, origin } = this.cfg;
    const g = cellOf(this.era);
    if (this.cell.width !== g.w) {
      this.cell.width = g.w;
      this.cell.height = g.h;
    }
    drawCell(this.kit, this.era, this.cell.getContext("2d")!, role, side, a, tm);
    const footX = Math.round(origin[0] + a.x * T + T / 2);
    const ground = Math.round(origin[1] + a.y * T + T);
    if (a.lift > 0.02 || a.mode === "normal") shadow(ctx, footX, ground - 2, Math.round(g.size * 0.3 * (1 - Math.min(0.5, a.lift * 0.4))), Math.max(1, Math.round(g.size / 12)), 0.4);
    ctx.drawImage(this.cell, footX - g.left - g.size / 2, ground - g.floor);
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

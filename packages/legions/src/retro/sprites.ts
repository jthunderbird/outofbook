// The Stormcourt's 2D sprites, in profile and facing right (the dark side is the same
// sprite mirrored). Each piece is a flat skeleton, bones and joints as in the 3D
// rigs, and every frame is that skeleton posed by the same animation clips
// (clips.ts) and drawn on top: so the pawn's knees and elbows bend, the horse
// gallops on four jointed legs, the robed pieces swing their arms and staffs.
// Two resolutions from one set of shapes in a 32-unit space: 16-bit (32x32,
// five-tone dithered shading, many frames) and 8-bit (16x16, flat color with a
// rim shade, fewer frames, as the consoles had).
import { Sprite, darken, tones } from "./kit2d";
import type { Anim } from "./action";
import { CLIPS, type Clip, type Pose } from "./clips";
import type { Pal, Role } from "./palettes";

export type PixelEra = 8 | 16;
/** Frames per animation by era. */
export const FRAMES: Record<PixelEra, Record<Anim, number>> = {
  16: { idle: 4, walk: 6, attack: 7, cast: 6, hit: 3, die: 5, win: 4 },
  8: { idle: 2, walk: 4, attack: 4, cast: 3, hit: 2, die: 3, win: 2 },
};
/** The animations each piece has (the others fall back to idle). */
export const ANIMS: Record<Role, Anim[]> = {
  k: ["idle", "walk", "cast", "hit", "die", "win"],
  q: ["idle", "walk", "cast", "hit", "die", "win"],
  b: ["idle", "walk", "cast", "hit", "die", "win"],
  n: ["idle", "walk", "attack", "hit", "die", "win"],
  r: ["idle", "hit", "die", "win"],
  p: ["idle", "walk", "attack", "hit", "die", "win"],
};
/** Cycles per second of the looping animations. */
export const CYCLE: Record<Role, number> = { k: 1.35, q: 1.35, b: 1.35, n: 1.5, r: 1, p: 1.35 };

export const INK = "#17111f";
export type P = [number, number];
export const U = 28; // 3D units to sprite pixels

/** A tribe's animation tables: its clips, the animations each piece has and the cycles per second of its loops. */
export interface Moves {
  clips: Record<Role, Record<Anim, Clip>>;
  anims: Record<Role, Anim[]>;
  cycle: Record<Role, number>;
}
export const STORM_MOVES: Moves = { clips: CLIPS, anims: ANIMS, cycle: CYCLE };

/** The clip for a frame: loops sample a stretch of the clock, the rest sample their progress. */
export function poseWith(m: Moves, era: PixelEra, role: Role, anim: Anim, f: number): Pose {
  if (!m.anims[role].includes(anim)) anim = "idle";
  const n = FRAMES[era][anim];
  f = ((f % n) + n) % n;
  const loop = anim === "idle" || anim === "walk";
  const t = loop ? (f / n) * (anim === "idle" ? 2.6 : 1 / m.cycle[role]) : 0;
  const ap = loop ? 0 : anim === "die" || anim === "hit" || anim === "win" ? (n > 1 ? f / (n - 1) : 0.3) : (f + 0.5) / n;
  return m.clips[role][anim](ap, t);
}
export const poseFor = (era: PixelEra, role: Role, anim: Anim, f: number): Pose => poseWith(STORM_MOVES, era, role, anim, f);

/** Drawing helpers: shapes in the 32-space, placed on whichever sprite size. */
export class G {
  readonly k: number;
  readonly hi: boolean;
  constructor(
    readonly s: Sprite,
    readonly p: Pal,
    readonly pose: Pose,
  ) {
    this.k = s.w / 32;
    this.hi = s.w >= 32;
  }
  /** a joint's turn about the sideways axis */
  J = (n: string) => this.pose[n]?.[0] ?? 0;
  R = (x0: number, y0: number, x1: number, y1: number) => this.s.rect(x0 * this.k, y0 * this.k, x1 * this.k - (this.hi ? 0 : 0.5), y1 * this.k - (this.hi ? 0 : 0.5));
  E = (cx: number, cy: number, rx: number, ry: number) => this.s.ell(cx * this.k, cy * this.k, Math.max(0.8, rx * this.k), Math.max(0.8, ry * this.k));
  PL = (pts: P[]) => this.s.poly(pts.map(([x, y]) => [x * this.k, y * this.k] as P));
  L = (a: P, b: P, r: number) => this.s.line(a[0] * this.k, a[1] * this.k, b[0] * this.k, b[1] * this.k, Math.max(0.55, r * this.k));
  /** a turned ellipse, as a polygon */
  EP = (c: P, rx: number, ry: number, ang: number) => {
    const pts: P[] = [];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const x = Math.cos(a) * rx;
      const y = Math.sin(a) * ry;
      pts.push([c[0] + x * Math.cos(ang) - y * Math.sin(ang), c[1] + x * Math.sin(ang) + y * Math.cos(ang)]);
    }
    return this.PL(pts);
  };
  fill = (m: Uint8Array, hex: string, o?: Parameters<Sprite["smooth"]>[2]) => (this.hi ? this.s.smooth(m, tones(hex), o) : this.s.rim(m, hex, darken(hex, 0.7)));
  flat = (m: Uint8Array, hex: string) => this.s.flat(m, hex);
  dot = (p: P, c: string) => this.s.dot(p[0] * this.k, p[1] * this.k, c);
  spark = (p: P, c = "#ffffff") => {
    this.dot(p, c);
    if (this.hi) {
      this.dot([p[0] - 1, p[1]], c);
      this.dot([p[0] + 1, p[1]], c);
      this.dot([p[0], p[1] - 1], c);
      this.dot([p[0], p[1] + 1], c);
    }
  };
}
// bone directions for a joint turned by th: a hanging bone, an upright bone, a forward bone
export const dd = (th: number): P => [-Math.sin(th), Math.cos(th)];
export const du = (th: number): P => [Math.sin(th), -Math.cos(th)];
export const fw = (th: number): P => [Math.cos(th), Math.sin(th)];
export const mv = (p: P, d: P, l: number): P => [p[0] + d[0] * l, p[1] + d[1] * l];
/** A point in a bone's own frame: x forward, y up, for a bone turned th from upright. */
export const loc =
  (c: P, th: number) =>
  (lx: number, ly: number): P => [c[0] + Math.cos(th) * lx + Math.sin(th) * ly, c[1] + Math.sin(th) * lx - Math.cos(th) * ly];

// ----------------------------------------------------------------- pawn
function pawn(g: G) {
  const { p } = g;
  const J = g.J;
  const root = g.pose.root ?? [0, 0, 0];
  const hip: P = [16 + root[2] * U, 20.8 - root[1] * U];
  const sp = J("spine");
  const ch = sp + J("chest");
  const chestBase = mv(hip, du(sp), 4.5);
  const sh = mv(chestBase, du(ch), 3.2);
  const hd = ch + J("head");
  const head = mv(sh, du(hd), 5.2);
  const leg = (side: "L" | "R", far: boolean) => {
    const a = J("th" + side);
    const knee = mv(hip, dd(a), 4.6);
    const b = a + J("sh" + side);
    const ankle = mv(knee, dd(b), 4.6);
    const col = far ? p.armor2 : p.armor;
    g.fill(g.L(hip, knee, 1.9), col, { round: 1 });
    g.fill(g.L(knee, ankle, 1.7), col, { round: 1 });
    g.fill(g.EP(knee, 2.1, 2.1, 0), col, { round: 1 });
    g.fill(
      g.PL([
        [ankle[0] - 1.8, ankle[1] - 1.2],
        [ankle[0] + 4, ankle[1] - 0.6],
        [ankle[0] + 4, ankle[1] + 1.6],
        [ankle[0] - 1.8, ankle[1] + 1.6],
      ]),
      far ? darken(p.armor2, 0.8) : p.armor2,
      { round: 1 },
    );
  };
  const armOf = (side: "L" | "R", far: boolean) => {
    const a = ch + J("ua" + side);
    const elbow = mv(sh, dd(a), 4.4);
    const b = a + J("fa" + side);
    const wrist = mv(elbow, dd(b), 4.4);
    const col = far ? p.armor2 : p.armor;
    g.fill(g.L(sh, elbow, 1.8), col, { round: 1 });
    g.fill(g.L(elbow, wrist, 1.6), col, { round: 1 });
    g.fill(g.EP(wrist, 1.9, 1.9, 0), p.armor2, { round: 1 });
    return { wrist, b };
  };
  leg("L", true);
  // the shield arm, behind the body, with the shield held out in front of the chest
  const far = armOf("L", true);
  g.fill(g.EP([far.wrist[0] + 1.5, far.wrist[1] - 1], 2.6, 4.2, 0.1), p.gold, { round: 1 });
  g.dot([far.wrist[0] + 1.5, far.wrist[1] - 1], p.glow);
  // tabard and belt
  const n1 = fw(sp);
  g.fill(g.PL([mv(hip, n1, -4.6), mv(hip, n1, 4.6), mv(sh, fw(ch), 5.2), mv(sh, fw(ch), -5.2)]), p.robe, { round: 2 });
  g.fill(g.L(mv(hip, du(sp), 0.5), mv(sh, du(ch), -2.5), 1.1), p.gold, { round: 1 });
  g.fill(g.L(mv(hip, du(sp), 2.2), mv(hip, du(sp), 2.2), 1), p.armor2, { round: 1 });
  g.flat(g.PL([mv(mv(hip, du(sp), 2), n1, -4.7), mv(mv(hip, du(sp), 2), n1, 4.7), mv(mv(hip, du(sp), 3.1), n1, 4.7), mv(mv(hip, du(sp), 3.1), n1, -4.7)]), p.armor2);
  leg("R", false);
  // helmet, visor, plume, crest
  const H = loc(head, hd);
  g.fill(g.PL([H(-4, 0), H(-9, 2), H(-8, 8), H(-3, 5)]), p.accent, { round: 1 });
  g.fill(g.EP(head, 5.4, 5.4, hd), p.armor, { round: 2 });
  g.flat(g.PL([H(0.6, 1.4), H(5.6, 1.4), H(5.6, -0.2), H(0.6, -0.2)]), INK);
  g.dot(H(3.6, 0.6), p.glow);
  g.flat(g.L(H(-5, 3.4), H(5, 3.4), 0.8), p.gold);
  g.fill(g.PL([H(-1.2, 5), H(0.6, 9), H(2.4, 5)]), p.accent, { round: 1, dither: false });
  // the sword arm, last, with the blade carrying on along the forearm
  const near = armOf("R", false);
  const tip = mv(near.wrist, dd(near.b), 11);
  g.flat(g.L(near.wrist, tip, 0.9), p.armor);
  g.flat(g.L(near.wrist, tip, 0.35), "#ffffff");
  const gd = fw(near.b);
  g.flat(g.L(mv(near.wrist, gd, -2.4), mv(near.wrist, gd, 2.4), 0.7), p.gold);
}

// --------------------------------------------------------------- knight
function knight(g: G) {
  const { p } = g;
  const J = g.J;
  const root = g.pose.root ?? [0, 0, 0];
  const pel: P = [9 + root[2] * U, 16.2 - root[1] * U];
  const pitch = J("pelvis");
  const sp = pitch + J("spine");
  const chestP = mv(pel, fw(sp), 11.5);
  const cp = sp + J("chest");
  const col = p.horse;
  const col2 = p.horse2;
  // legs: upper, joint, lower, hoof; the far ones darker
  const leg = (name: string, from: P, base: number, len1: number, len2: number, far: boolean, lean: number) => {
    const a = base + J(name + "U");
    const knee = mv(from, dd(a + lean), len1);
    const b = a + J(name + "L");
    const hoof = mv(knee, dd(b), len2);
    const c = far ? col2 : col;
    g.fill(g.L(from, knee, far ? 1.7 : 2), c, { round: 1 });
    g.fill(g.L(knee, hoof, far ? 1.4 : 1.6), c, { round: 1 });
    g.flat(
      g.PL([
        [hoof[0] - 1.2, hoof[1] - 1.4],
        [hoof[0] + 1.8, hoof[1] - 0.6],
        [hoof[0] + 1.8, hoof[1] + 1],
        [hoof[0] - 1.2, hoof[1] + 1],
      ]),
      col2,
    );
  };
  // hind legs are planted: they turn against the pelvis so the hooves stay down
  const hindBase = 0;
  const neck1 = cp + J("neck1");
  const neckA = chestP;
  const neckM = mv(neckA, du(neck1 + 0.4), 6);
  const n2 = neck1 + J("neck2");
  const neckT = mv(neckM, du(n2 + 0.3), 6);
  const hdA = n2 + J("head");
  const headC = mv(neckT, du(hdA + 1.75), 3.6);
  // tail and mane first
  const tA = pitch + J("tail1");
  const tail1 = mv([pel[0] - 1.5, pel[1] - 1], dd(tA + 0.5), 6.5);
  const tail2 = mv(tail1, dd(tA + 0.5 + J("tail2")), 6.5);
  g.fill(g.L([pel[0] - 1.5, pel[1] - 1], tail1, 2.2), p.glow, { round: 1 });
  g.fill(g.L(tail1, tail2, 1.5), p.glow, { round: 1 });
  leg("hl", [pel[0] + 0.5, pel[1] + 2], hindBase - pitch * 0.9, 5.5, 6, true, 0);
  leg("fl", mv(chestP, du(cp), -2.5), cp, 5.5, 6, true, 0.15);
  g.fill(g.PL([mv(neckA, du(neck1), -1), mv(neckM, du(neck1 + 0.4), -2), mv(neckT, du(n2), -1.5), mv(neckT, du(n2 + 0.4), -4), mv(neckM, du(neck1), -4.5), mv(neckA, fw(sp), -3)]), p.glow, {
    round: 1,
  });
  // barrel
  const mid = mv(pel, fw(sp), 6.2);
  g.fill(g.EP(mid, 9.4, 5.2, sp), col, { round: 2 });
  g.fill(g.PL([mv(mv(pel, fw(sp), 3), du(sp), 5), mv(mv(pel, fw(sp), 11), du(sp), 5), mv(mv(pel, fw(sp), 11), du(sp), 2), mv(mv(pel, fw(sp), 3), du(sp), 2)]), p.robe, { round: 1 });
  g.flat(g.L(mv(mv(pel, fw(sp), 3), du(sp), 2), mv(mv(pel, fw(sp), 11), du(sp), 2), 0.6), p.gold);
  // neck, head, gold face plate, ears
  g.fill(g.PL([mv(neckA, fw(sp), -3.5), mv(neckA, fw(sp), 3), mv(neckM, fw(cp), 3), mv(neckT, fw(n2), 2.6), mv(neckT, fw(n2), -2.2), mv(neckM, fw(neck1), -3.2)]), col, { round: 2 });
  const Hh = loc(headC, hdA + 1.75 - Math.PI / 2);
  g.fill(g.PL([Hh(-4.5, -2.2), Hh(3.8, -2.6), Hh(5.2, 0), Hh(3.8, 2.4), Hh(-4.4, 2.6)].map(([x, y]) => [x, y] as P)), col, { round: 1 });
  g.fill(g.PL([Hh(-3, 2.2), Hh(-3.4, 6.2), Hh(-0.4, 2.6)]), col, { round: 1, dither: false });
  g.flat(g.PL([Hh(-3, 1.2), Hh(1, 1.6), Hh(1.4, 0), Hh(-3, 0.2)]), p.gold);
  g.dot(Hh(-0.5, 0.8), INK);
  g.dot(Hh(4.4, -1), INK);
  // the near legs and the gold chest plate
  g.fill(g.EP(mv(chestP, fw(cp), 1.8), 3.2, 4.4, cp), p.gold, { round: 1 });
  g.dot(mv(chestP, fw(cp), 1.8), p.glow);
  leg("hr", [pel[0] + 1.5, pel[1] + 2.5], hindBase - pitch * 0.9, 5.5, 6, false, 0);
  leg("fr", mv(chestP, du(cp), -2), cp, 5.5, 6, false, 0.15);
}

// --------------------------------------------------------------- robed
export interface Robed {
  /** the skirt: the robe, its trim, its stripe, the hem width, the leg of cloth below the hip */
  robe: string;
  trim: string;
  hemW: number;
  skirtLen: number;
  sleeve: string;
  /** drawn first, behind everything: a train, a collar, hair */
  behind?: (g: G, hip: P, sh: P, ch: number, hd: number, head: P) => void;
  /** the collar, over the shoulders */
  collar?: (g: G, sh: P, ch: number) => void;
  /** the head and what it wears */
  head: (g: G, c: P, hd: number) => void;
  /** a held thing, drawn after the arms */
  held?: (g: G, side: "L" | "R", wrist: P, th: number) => void;
}
export function robed(g: G, o: Robed) {
  const J = g.J;
  const root = g.pose.root ?? [0, 0, 0];
  const hip: P = [16 + root[2] * U, 20.4 - root[1] * U];
  const sp = J("spine");
  const ch = sp + J("chest");
  const chestBase = mv(hip, du(sp), 3.8);
  const sh = mv(chestBase, du(ch), 3.4);
  const hd = ch + J("head");
  const head = mv(sh, du(hd), 4.4);
  o.behind?.(g, hip, sh, ch, hd, head);
  const arm = (side: "L" | "R") => {
    const a = ch + J("ua" + side);
    const elbow = mv(sh, dd(a), 4.2);
    const b = a + J("fa" + side);
    const wrist = mv(elbow, dd(b), 4.2);
    return { elbow, wrist, a, b };
  };
  const aL = arm("L");
  const aR = arm("R");
  const limb = (a: ReturnType<typeof arm>, far: boolean) => {
    const c = far ? darken(o.sleeve, 0.75) : o.sleeve;
    g.fill(g.L(sh, a.elbow, 2.2), c, { round: 1 });
    g.fill(g.L(a.elbow, a.wrist, 2), c, { round: 1 });
    g.fill(g.EP(a.elbow, 2.3, 2.3, 0), c, { round: 1 });
    g.fill(g.EP(a.wrist, 1.8, 1.8, 0), g.p.skin, { round: 1 });
  };
  limb(aL, true);
  o.held?.(g, "L", aL.wrist, aL.b);
  // skirt: a bell that swings from the hip
  const th = J("skirt");
  const hem = mv(hip, dd(th), o.skirtLen);
  g.fill(
    g.PL([
      [hip[0] - 5, hip[1]],
      [hip[0] + 5, hip[1]],
      [hem[0] + o.hemW, hem[1]],
      [hem[0] - o.hemW, hem[1]],
    ]),
    o.robe,
    { round: 3, light: [-0.9, -0.3] },
  );
  g.fill(
    g.PL([
      [hem[0] - o.hemW, hem[1] - 1.8],
      [hem[0] + o.hemW, hem[1] - 1.8],
      [hem[0] + o.hemW, hem[1]],
      [hem[0] - o.hemW, hem[1]],
    ]),
    o.trim,
    { round: 1 },
  );
  g.fill(g.L(hip, mv(hem, [0, 1], -1.8), 1.1), o.trim, { round: 1 });
  // bodice, collar, head
  const f1 = fw(sp);
  g.fill(g.PL([mv(hip, f1, -5), mv(hip, f1, 5.5), mv(sh, fw(ch), 6.4), mv(sh, fw(ch), -5.6)]), o.robe, { round: 2 });
  g.fill(g.L(hip, sh, 1.1), o.trim, { round: 1 });
  o.collar?.(g, sh, ch);
  o.head(g, head, hd);
  limb(aR, false);
  o.held?.(g, "R", aR.wrist, aR.b);
}

// ----------------------------------------------------------------- king
function king(g: G) {
  const { p } = g;
  const orb = g.pose["orb:s"]?.[0] ?? 1;
  robed(g, {
    robe: p.robe,
    trim: p.gold,
    hemW: 9,
    skirtLen: 9.6,
    sleeve: p.robe,
    collar: (g, sh, ch) => {
      g.fill(g.EP(sh, 8.4, 3.8, ch + Math.PI / 2 - 1.5707), p.trim, { round: 2 });
      g.fill(g.EP(mv(sh, fw(ch), -5), 3.8, 3.2, 0), p.trim, { round: 1 });
    },
    head: (g, c, hd) => {
      const H = loc(c, hd);
      g.fill(g.EP(c, 4.6, 5, hd), p.skin, { round: 2 });
      g.fill(g.EP(H(4.3, -0.6), 1.4, 1.2, 0), p.skin, { round: 1 });
      g.fill(g.PL([H(-3, -2), H(4, -2), H(5, -7), H(1, -9), H(-3, -6)]), p.beard, { round: 1 });
      g.dot(H(2, 0.5), INK);
      g.fill(g.PL([H(-5, 4.4), H(4.6, 4.4), H(4.6, 2.6), H(-5, 2.6)]), p.gold, { round: 1 });
      for (const [dx, h] of [
        [-5, 4],
        [-2.5, 6],
        [0, 8],
        [2.5, 6],
        [4.5, 4],
      ] as const)
        g.fill(g.PL([H(dx - 1.4, 5.2), H(dx, 5.2 + h), H(dx + 1.4, 5.2)]), p.gold, { round: 1, dither: false });
      g.dot(H(0, 3.5), p.glow);
    },
    held: (g, side, wrist, th) => {
      if (side !== "R") return;
      // the staff stays upright in the fist, the orb flaring at its head
      const s = th + (g.pose.staff?.[0] ?? 0);
      const base = mv(wrist, du(s), -9);
      const top = mv(wrist, du(s), 13);
      g.fill(g.L(base, top, 0.9), p.gold, { round: 1 });
      const r = 2.6 * orb;
      g.fill(g.EP(mv(top, du(s), 1.8), r, r, 0), p.glow, { round: 1 });
      g.spark(mv(top, du(s), 1.8));
      if (orb > 1.4) for (let i = 0; i < 4; i++) g.spark([top[0] + Math.cos(i * 1.6 + orb * 3) * (r + 2.5), top[1] - 1.8 + Math.sin(i * 1.6 + orb * 3) * (r + 2.5)], i % 2 ? "#ffffff" : p.glow);
    },
  });
}

// ---------------------------------------------------------------- queen
function queen(g: G) {
  const { p } = g;
  const fireL = g.pose["fireL:s"]?.[0] ?? 0;
  const fireR = g.pose["fireR:s"]?.[0] ?? 0;
  robed(g, {
    robe: p.robe,
    trim: p.accent,
    hemW: 10.5,
    skirtLen: 9.6,
    sleeve: p.robe,
    behind: (g, hip, sh, ch, hd, head) => {
      const hair = g.J("hair");
      const Hn = loc(head, hd);
      // the fan collar, the long hair swaying, the train
      g.fill(g.PL([Hn(-3, -7), Hn(-9, 8), Hn(-6, 4), Hn(-4, 11), Hn(-1, 5), Hn(1, -3)]), p.trim, { round: 1 });
      g.fill(g.PL([Hn(-3, 3), Hn(-7, -3 - hair * 4), Hn(-9 - hair * 6, -11), Hn(-6, -12), Hn(-2, -2)]), p.robe2, { round: 2 });
      g.fill(
        g.PL([
          [hip[0] - 3, hip[1] + 4],
          [hip[0] - 13, 29.5],
          [hip[0] - 4, 29.5],
        ]),
        p.accent,
        { round: 1 },
      );
    },
    head: (g, c, hd) => {
      const H = loc(c, hd);
      g.fill(g.EP(c, 4.3, 4.8, hd), p.skin, { round: 2 });
      g.fill(g.EP(H(4, -0.6), 1.2, 1.1, 0), p.skin, { round: 1 });
      g.dot(H(2, 0.5), INK);
      g.dot(H(3.2, -2.6), p.accent);
      g.fill(g.PL([H(-5, 4.4), H(4.4, 4.4), H(4.4, 2.8), H(-5, 2.8)]), p.gold, { round: 1 });
      for (const dx of [-3.6, 0, 3.4]) g.fill(g.EP(H(dx, 5.6), 1.5, 2.4, hd), p.gold, { round: 1 });
      g.dot(H(0, 3.6), p.glow);
    },
    held: (g, side, wrist, th) => {
      const f = side === "L" ? fireL : fireR;
      if (f < 0.2) return;
      const c = mv(wrist, fw(th), 3.2);
      const r = 1.4 + 3.2 * f;
      g.fill(g.EP(c, r, r, 0), "#ff7a1a", { round: 1 });
      g.fill(g.EP(c, r * 0.55, r * 0.55, 0), "#ffd23a", { round: 1 });
      if (f > 0.8) g.spark([c[0] + r * 0.9, c[1] - r], "#ffd23a");
    },
  });
}

// --------------------------------------------------------------- bishop
function bishop(g: G) {
  const { p } = g;
  const bolt = g.pose["bolt:s"]?.[0] ?? 1;
  robed(g, {
    robe: p.robe,
    trim: p.gold,
    hemW: 9,
    skirtLen: 9.6,
    sleeve: p.robe,
    collar: (g, sh, ch) => g.fill(g.EP(sh, 7.6, 3.2, ch), p.trim, { round: 1 }),
    head: (g, c, hd) => {
      const H = loc(c, hd);
      // the tall pointed hood bent back at the tip, the dark face with a glowing eye, a long pointed ear
      g.fill(g.PL([H(-6, -3), H(-1, 2), H(2, 7.5), H(-5, 10), H(-2, 5), H(5, -3)]), p.robe, { round: 3, light: [-0.8, -0.5] });
      g.fill(g.PL([H(-1, 9), H(-6, 12), H(-4, 9)]), p.robe, { round: 1, dither: false });
      g.fill(g.EP(H(2, 0.5), 3.4, 4.2, hd), INK, { round: 0, dither: false });
      g.fill(g.EP(H(3, 1.4), 1.3, 0.9, 0), p.glow, { round: 0, dither: false });
      g.fill(g.PL([H(-5, -2), H(-11, 3), H(-5, 1)]), p.robe, { round: 1, dither: false });
      g.flat(g.L(H(-5, -4.4), H(5, -4.4), 0.7), p.gold);
    },
    held: (g, side, wrist, th) => {
      if (side !== "L") return;
      const s = th + (g.pose.staff?.[0] ?? 0);
      const base = mv(wrist, du(s), -9);
      const top = mv(wrist, du(s), 14);
      g.fill(g.L(base, top, 0.9), p.gold, { round: 1 });
      const Hb = loc(top, s);
      const z = 1 + (bolt - 1) * 0.5;
      g.fill(g.PL([Hb(-1 * z, 0), Hb(3 * z, 3 * z), Hb(0.5 * z, 5 * z), Hb(2 * z, 9 * z), Hb(-2 * z, 4 * z), Hb(0.5 * z, 2.6 * z)]), p.glow, { round: 1, dither: false });
      if (bolt > 1.5) for (let i = 0; i < 3; i++) g.spark([top[0] + (i - 1) * 4, top[1] - 3 - i * 3], i % 2 ? "#ffffff" : p.glow);
    },
  });
}

// ----------------------------------------------------------------- rook
function rook(g: G) {
  const { p } = g;
  const drum = g.pose["drum:s"]?.[1] ?? 1;
  const crown = g.pose.crown ?? [0, 0, 0];
  const shake = (g.pose.body?.[2] ?? 0) * 40;
  const glowS = g.pose["glow:s"]?.[0] ?? 1;
  const top = 30 - 18 * drum;
  // a round, heavy tower: shaded like a cylinder, big merlons, a gold band, a lit door
  g.fill(
    g.PL([
      [6 + shake, 29.5],
      [7 + shake, top],
      [25 + shake, top],
      [26 + shake, 29.5],
    ]),
    p.stone,
    { light: [-1, -0.1], round: 3 },
  );
  const lift = crown[0] * 5;
  const slide = crown[1] * 6;
  for (const [x0, x1] of [
    [5, 11],
    [13, 19.5],
    [21.5, 27],
  ] as const)
    g.fill(g.R(x0 + shake + slide, top - 9 - lift, x1 + shake + slide, top), p.stone, { light: [-1, -0.1], round: 2 });
  g.fill(g.R(5 + shake, top - 1 - lift * 0.4, 27 + shake, top + 2.5), p.gold, { round: 1 });
  g.fill(g.R(5 + shake, 28, 27 + shake, 30), p.stone2, { round: 1 });
  if (drum > 0.8) {
    for (let y = 16; y < 28; y += 4) g.flat(g.R(7 + shake, y, 25 + shake, y + 0.5), p.stone2);
    g.flat(
      g.PL([
        [17 + shake, 29],
        [17 + shake, 23],
        [19 + shake, 21],
        [22 + shake, 23],
        [22 + shake, 29],
      ]),
      INK,
    );
    g.flat(g.R(19 + shake, 24, 20 + shake, 29), glowS > 1.15 ? "#ffffff" : p.glow);
    g.flat(g.R(10 + shake, 18, 11.4 + shake, 22), p.glow);
  }
  g.spark([16 + shake + slide, top - 12 - lift], p.glow);
}

const PIECES: Record<Role, (g: G) => void> = { k: king, q: queen, b: bishop, n: knight, r: rook, p: pawn };

/** One frame of one piece, drawn onto a new sprite (the pieces draw it, the moves pose it). */
export function drawWith(pieces: Record<Role, (g: G) => void>, moves: Moves, era: PixelEra, role: Role, pal: Pal, anim: Anim, f: number, s: Sprite) {
  const pose = poseWith(moves, era, role, anim, f);
  pieces[role](new G(s, pal, pose));
  const k = s.w / 32;
  const body = pose.body;
  if (body) {
    if (role === "n") {
      // a horse falling lies on its side: lower, longer
      const lie = Math.min(1, Math.abs(body[2]) / 1.45);
      if (lie > 0.05) s.squash(1 + 0.12 * lie, 1 - 0.5 * lie, 16 * k, 30 * k);
    } else if ((role !== "r" || pieces !== PIECES) && Math.abs(body[0]) > 0.02) s.rotate(body[0], 16 * k, 30 * k);
  }
}

export const drawSprite = (era: PixelEra, role: Role, pal: Pal, anim: Anim, f: number, s: Sprite) => drawWith(PIECES, STORM_MOVES, era, role, pal, anim, f, s);

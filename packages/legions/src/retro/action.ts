// Choreography for the Stormcourt's moves and takes, the same in spirit as the
// game's own: the king floats and withers what he takes; the queen opens a pit of
// fire; the bishop travels by lightning; the knight gallops its L and cuts the
// piece down; the rook is torn down and rebuilt (and, to take, dropped through a
// portal onto the piece); the pawn marches and chops. An action is described once
// here as a pure function of time; each console era then draws that frame its
// own way. The mover is the light side, the victim the dark side's pawn.
import type { Role } from "./palettes";

export type Kind = "move" | "take";
export type Mode = "normal" | "shatter" | "rebuild" | "cut" | "burn" | "wither" | "squash" | "sink" | "emerge" | "hidden" | "wood" | "swallow";
export type Anim = "idle" | "walk" | "attack" | "cast" | "hit" | "die" | "win";

export interface Actor {
  /** board position in squares (0..5 across, 0..3 deep; 3 is the front) */
  x: number;
  y: number;
  /** height off the ground in squares */
  lift: number;
  /** body tilt in radians (a lean or a sway) */
  tilt: number;
  /** -1 facing left, 1 right */
  face: number;
  /** a shake in squares */
  shake: number;
  mode: Mode;
  /** progress of the mode, 0..1 */
  p: number;
  /** which animation the body plays, and how far through it (0..1; a walk loops on its own) */
  anim: Anim;
  ap: number;
  /** overall size (a piece dropping out of a portal grows into place) */
  sc: number;
}
export interface Fx {
  kind: "portal" | "pit" | "bolt" | "slash" | "dust" | "flash" | "debris" | "wither" | "charge" | "thorns" | "vines" | "trap" | "tree" | "mound" | "leaves" | "flowers" | "shock";
  x: number;
  y: number;
  /** second point (a bolt's start, debris' destination) */
  x2?: number;
  y2?: number;
  /** height of the effect's point, in squares */
  lift?: number;
  /** progress 0..1 across its life */
  p: number;
  /** the colors of the side that made it (a tribe's palette), where an effect takes them */
  pal?: Record<string, string>;
}
export interface Frame {
  mover: Actor;
  victim: Actor | null;
  fx: Fx[];
}
export interface Action {
  role: Role;
  kind: Kind;
  from: [number, number];
  to: [number, number];
  dur: number;
  label: string;
}

/** How high above the victim the second portal hangs, in squares. */
export const PORTAL = 1.3;
export const clamp = (v: number) => Math.max(0, Math.min(1, v));
/** progress of t between a and b, 0..1 */
export const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const smooth = (v: number) => v * v * (3 - 2 * v);
export const mix = (a: number, b: number, v: number) => a + (b - a) * v;
export const actor = (x: number, y: number, o: Partial<Actor> = {}): Actor => ({ x, y, lift: 0, tilt: 0, face: 1, shake: 0, mode: "normal", p: 0, anim: "idle", ap: 0, sc: 1, ...o });
const ease = smooth;
const lerp = mix;

const NAMES: Record<Role, string> = { k: "King", q: "Queen", b: "Bishop", n: "Knight", r: "Rook", p: "Pawn" };

// the light side stands on the left and faces right; the dark side faces left
const PATHS: Record<Role, { from: [number, number]; move: [number, number]; take: [number, number] }> = {
  k: { from: [1, 2], move: [2, 1], take: [2, 1] },
  q: { from: [0, 3], move: [3, 0], take: [3, 0] },
  b: { from: [1, 3], move: [4, 0], take: [4, 0] },
  n: { from: [1, 3], move: [3, 2], take: [3, 2] },
  r: { from: [0, 2], move: [4, 2], take: [4, 2] },
  p: { from: [2, 2], move: [3, 2], take: [3, 1] },
};
const DUR: Record<Role, [number, number]> = { k: [1.9, 3.0], q: [1.9, 3.2], b: [1.7, 2.4], n: [1.9, 3.0], r: [2.0, 3.5], p: [1.5, 2.5] };

export function action(role: Role, kind: Kind): Action {
  const { from, move, take } = PATHS[role];
  return { role, kind, from, to: kind === "move" ? move : take, dur: DUR[role][kind === "move" ? 0 : 1], label: `${NAMES[role]} ${kind === "move" ? "moves" : "takes"}` };
}

/** The frame of an action at time t (seconds). */
export function frame(a: Action, t: number): Frame {
  const [fx0, fy0] = a.from;
  const [tx, ty] = a.to;
  const take = a.kind === "take";
  const face = 1;
  const fx: Fx[] = [];
  const at = (u: number) => [lerp(fx0, tx, u), lerp(fy0, ty, u)] as const;
  let mover = actor(fx0, fy0, { face });
  let victim: Actor | null = take ? actor(tx, ty, { face: -1 }) : null;
  // the victim reels, then goes down, while the effect on it plays
  const hit = (from: number, to: number, mode: Mode, shakeAt?: [number, number]): Actor => {
    const h0 = shakeAt?.[0] ?? from;
    const reel = seg(t, h0, h0 + 0.3);
    return actor(tx, ty, {
      face: -1,
      mode: t > from ? mode : "normal",
      p: seg(t, from, to),
      anim: t <= h0 ? "idle" : t < h0 + 0.3 ? "hit" : "die",
      ap: t < h0 + 0.3 ? reel : seg(t, h0 + 0.3, to),
      shake: shakeAt && t > shakeAt[0] && t < shakeAt[1] ? 0.025 : 0,
    });
  };

  switch (a.role) {
    case "k": {
      const hover = 0.14;
      if (!take) {
        const u = ease(seg(t, 0.25, 1.55));
        const [x, y] = at(u);
        mover = actor(x, y, { face, lift: hover + 0.1 * Math.sin(Math.PI * u) + 0.03 * Math.sin(t * 5), tilt: 0.08 * Math.sin(Math.PI * u), anim: u > 0 && u < 1 ? "walk" : "idle" });
      } else {
        // he stops short, raises his staff and the victim withers; then he floats onto the square
        const stop = 0.55;
        const u = ease(seg(t, 0.2, 0.9)) * stop + ease(seg(t, 2.0, 2.7)) * (1 - stop);
        const [x, y] = at(u);
        const casting = t > 0.85 && t < 2.0;
        mover = actor(x, y, { face, lift: hover + 0.03 * Math.sin(t * 5), anim: casting ? "cast" : u > 0 && u < 1 ? "walk" : "idle", ap: seg(t, 0.85, 2.0) });
        victim = hit(1.0, 2.0, "wither");
        if (t > 0.9 && t < 2.2) fx.push({ kind: "wither", x: tx, y: ty, p: seg(t, 0.9, 2.2) });
      }
      break;
    }
    case "q": {
      const sway = (u: number) => 0.05 * Math.sin(u * 9);
      if (!take) {
        const u = ease(seg(t, 0.2, 1.6));
        const [x, y] = at(u);
        mover = actor(x, y, { face, tilt: sway(u) * Math.sin(Math.PI * u), anim: u > 0 && u < 1 ? "walk" : "idle" });
      } else {
        const open = seg(t, 0.25, 1.0);
        const close = seg(t, 2.3, 3.0);
        fx.push({ kind: "pit", x: tx, y: ty, p: open * (1 - close) });
        const u = ease(seg(t, 1.9, 2.8));
        const [x, y] = at(u);
        mover = actor(x, y, { face, anim: t > 0.2 && t < 1.7 ? "cast" : u > 0 && u < 1 ? "walk" : "idle", ap: seg(t, 0.2, 1.7), tilt: sway(u) * Math.sin(Math.PI * u) });
        victim = hit(0.9, 2.0, "burn", [0.9, 1.8]);
      }
      break;
    }
    case "b": {
      const gone = take ? 1.25 : 0.4;
      const back = take ? 1.55 : 0.62;
      const charge = take ? seg(t, 0.0, 0.5) : seg(t, 0.0, 0.34);
      mover = actor(fx0, fy0, { face, anim: charge > 0 && t < gone ? "cast" : "idle", ap: charge, shake: t < gone ? 0.03 * charge * Math.sin(t * 70) : 0, lift: 0.05 * charge });
      if (t >= gone && t < back) mover = actor(fx0, fy0, { mode: "hidden" });
      if (t >= back) mover = actor(tx, ty, { face, lift: 0.18 * (1 - ease(seg(t, back, back + 0.3))), anim: "cast", ap: 0.9 });
      if (!take) {
        if (t < gone) fx.push({ kind: "charge", x: fx0, y: fy0, p: charge });
        if (t >= 0.34 && t < 0.62) fx.push({ kind: "bolt", x: fx0, y: fy0, x2: tx, y2: ty, lift: 0.5, p: seg(t, 0.34, 0.62) });
        if (t >= 0.32 && t < 0.62) fx.push({ kind: "flash", x: fx0, y: fy0, p: seg(t, 0.32, 0.62) });
        if (t >= 0.5 && t < 0.9) fx.push({ kind: "flash", x: tx, y: ty, p: seg(t, 0.5, 0.9) });
      } else {
        if (t < 0.5) fx.push({ kind: "charge", x: fx0, y: fy0, p: charge });
        // the bolt falls from the sky onto the victim
        if (t >= 0.55 && t < 0.95) fx.push({ kind: "bolt", x: tx, y: ty, x2: tx, y2: ty, lift: 3.2, p: seg(t, 0.55, 0.95) });
        if (t >= 0.58 && t < 1.2) fx.push({ kind: "flash", x: tx, y: ty, p: seg(t, 0.58, 1.2) });
        victim = hit(0.62, 1.3, "shatter", [0.58, 0.7]);
        if (t >= 1.25 && t < 1.55) fx.push({ kind: "flash", x: fx0, y: fy0, p: seg(t, 1.25, 1.55) });
        if (t >= 1.5 && t < 1.9) fx.push({ kind: "flash", x: tx, y: ty, p: seg(t, 1.5, 1.9) });
      }
      break;
    }
    case "n": {
      // two bounds toward the victim's side of the board
      const mid: [number, number] = [fx0 + (tx - fx0) * 0.5, fy0 + (ty - fy0) * 0.6];
      const hop = (u: number) => 0.5 * Math.sin(Math.PI * u);
      const gallop = (u1: number, u2: number) => (u1 > 0 && u1 < 1 ? "walk" : u2 > 0 && u2 < 1 ? "walk" : "idle");
      if (!take) {
        const u1 = ease(seg(t, 0.2, 0.9));
        const u2 = ease(seg(t, 0.95, 1.65));
        const x = u2 > 0 ? lerp(mid[0], tx, u2) : lerp(fx0, mid[0], u1);
        const y = u2 > 0 ? lerp(mid[1], ty, u2) : lerp(fy0, mid[1], u1);
        mover = actor(x, y, { face, lift: u2 > 0 ? hop(u2) : hop(u1), tilt: u2 > 0 ? -0.15 * Math.sin(Math.PI * u2) : 0.15 * Math.sin(Math.PI * u1), anim: gallop(u1, u2) });
        if (t > 0.88 && t < 1.2) fx.push({ kind: "dust", x: mid[0], y: mid[1], p: seg(t, 0.88, 1.2) });
        if (t > 1.6 && t < 1.95) fx.push({ kind: "dust", x: tx, y: ty, p: seg(t, 1.6, 1.95) });
      } else {
        // the second bound ends beside the victim; it rears and strikes; then it steps in
        const near: [number, number] = [tx - 0.95, ty];
        const u1 = ease(seg(t, 0.2, 0.9));
        const u2 = ease(seg(t, 0.95, 1.55));
        const u3 = ease(seg(t, 2.35, 2.85));
        let x = u2 > 0 ? lerp(mid[0], near[0], u2) : lerp(fx0, mid[0], u1);
        let y = u2 > 0 ? lerp(mid[1], near[1], u2) : lerp(fy0, mid[1], u1);
        x = lerp(x, tx, u3);
        y = lerp(y, ty, u3);
        const striking = t > 1.6 && t < 2.35;
        mover = actor(x, y, {
          face,
          lift: u2 > 0 && u2 < 1 ? hop(u2) : u2 === 0 ? hop(u1) : 0,
          anim: striking ? "attack" : gallop(u1, u2) !== "idle" || u3 > 0 ? "walk" : "idle",
          ap: seg(t, 1.6, 2.35),
        });
        if (t > 0.88 && t < 1.2) fx.push({ kind: "dust", x: mid[0], y: mid[1], p: seg(t, 0.88, 1.2) });
        if (t > 1.5 && t < 1.85) fx.push({ kind: "dust", x: near[0], y: near[1], p: seg(t, 1.5, 1.85) });
        if (t > 1.95 && t < 2.35) fx.push({ kind: "slash", x: tx, y: ty, lift: 0.5, p: seg(t, 1.95, 2.35) });
        victim = hit(2.1, 3.0, "cut", [2.05, 2.2]);
      }
      break;
    }
    case "r": {
      const down = seg(t, 0.0, 0.55);
      if (!take) {
        mover = t < 0.6 ? actor(fx0, fy0, { mode: "shatter", p: down }) : t < 1.1 ? actor(tx, ty, { mode: "hidden" }) : actor(tx, ty, { mode: "rebuild", p: seg(t, 1.1, 1.8) });
        if (t > 0.45 && t < 1.25) fx.push({ kind: "debris", x: fx0, y: fy0, x2: tx, y2: ty, p: seg(t, 0.45, 1.25) });
        if (t > 1.7 && t < 2.0) fx.push({ kind: "dust", x: tx, y: ty, p: seg(t, 1.7, 2.0) });
      } else {
        // a portal opens on his own square and he drops through it; a second opens above the victim and he drops out onto it
        fx.push({ kind: "portal", x: fx0, y: fy0, lift: 0, p: seg(t, 0.15, 0.6) * (1 - seg(t, 1.2, 1.6)) });
        fx.push({ kind: "portal", x: tx, y: ty, lift: PORTAL, p: seg(t, 0.9, 1.5) * (1 - seg(t, 2.5, 3.1)) });
        if (t < 0.55) mover = actor(fx0, fy0, {});
        else if (t < 1.2) mover = actor(fx0, fy0, { mode: "sink", p: seg(t, 0.55, 1.2) });
        else if (t < 1.55) mover = actor(tx, ty, { mode: "hidden" });
        else {
          const f = ease(seg(t, 1.55, 1.95));
          const lift = PORTAL * (1 - f * f);
          mover = actor(tx, ty, { lift, mode: lift > 0.4 ? "emerge" : "normal", sc: lerp(0.45, 1, seg(t, 1.55, 1.75)) });
        }
        victim = actor(tx, ty, { face: -1, mode: t > 1.95 ? "squash" : "normal", p: seg(t, 1.95, 2.1) });
        if (t > 1.95 && t < 2.45) fx.push({ kind: "dust", x: tx, y: ty, p: seg(t, 1.95, 2.45) });
        if (t > 1.95 && t < 2.25) fx.push({ kind: "flash", x: tx, y: ty, p: seg(t, 1.95, 2.25) });
        if (t > 2.7) victim = null;
      }
      break;
    }
    case "p": {
      if (!take) {
        const u = seg(t, 0.15, 1.2);
        const [x, y] = at(ease(u));
        mover = actor(x, y, { face, lift: 0.05 * Math.abs(Math.sin(u * Math.PI * 2)), anim: u > 0 && u < 1 ? "walk" : "idle" });
      } else {
        const u = ease(seg(t, 0.15, 0.85));
        const u3 = ease(seg(t, 1.9, 2.3));
        const [x0, y0] = at(0.6);
        const x = lerp(lerp(fx0, x0, u), tx, u3);
        const y = lerp(lerp(fy0, y0, u), ty, u3);
        const striking = t > 0.9 && t < 1.7;
        mover = actor(x, y, { face, anim: striking ? "attack" : (u > 0 && u < 1) || (u3 > 0 && u3 < 1) ? "walk" : "idle", ap: seg(t, 0.9, 1.7) });
        if (t > 1.2 && t < 1.55) fx.push({ kind: "slash", x: tx, y: ty, lift: 0.45, p: seg(t, 1.2, 1.55) });
        victim = hit(1.3, 2.1, "cut", [1.25, 1.4]);
      }
      break;
    }
  }
  // a take ends with the winner's flourish
  if (take && t > a.dur - 0.8 && mover.anim === "idle" && mover.mode === "normal") {
    mover.anim = "win";
    mover.ap = seg(t, a.dur - 0.8, a.dur);
  }
  return { mover, victim, fx };
}

/** One animation on its own, looped: for looking at a piece's whole range of movement. */
export function solo(role: Role, anim: Anim, t: number): Frame {
  const len: Record<Anim, number> = { idle: 2.6, walk: 1.6, attack: 1.3, cast: 1.6, hit: 0.7, die: 1.4, win: 1.4 };
  const loop = anim === "idle" || anim === "walk";
  const ph = (t % (len[anim] + (loop ? 0 : 0.6))) / len[anim];
  const x = anim === "walk" ? 1.5 + ((t * 0.9) % 3) : 2.5;
  return { mover: actor(anim === "walk" ? x : 2.5, 2, { anim, ap: Math.min(1, ph), lift: role === "k" ? 0.14 : 0 }), victim: null, fx: [] };
}

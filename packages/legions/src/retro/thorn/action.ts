// Choreography for the Thornwood's moves and takes, in the spirit of the game's own: the
// Thornling marches and thrusts, and thorns drag its victim under; the Great Stag bounds
// its L, flowers springing where it lands, and tosses the piece it takes into a burst of
// leaves; the Thornpriest sinks into the board and runs under it as a heave of earth,
// thorns pulling its victim down where it rises; the Treant stomps and slams its fists on
// what it takes; the Dryad walks on a carpet of vines and a flytrap swallows her victim;
// the Elder Oak slams his staff and a tree grows through the piece, which turns to wood
// and crumbles into leaves. As for the Stormcourt, an action is a pure function of time.
import { actor, mix, seg, smooth, type Action, type Actor, type Frame, type Fx, type Kind, type Mode } from "../action";
import type { Role } from "../palettes";

const NAMES: Record<Role, string> = { k: "Elder Oak", q: "Dryad", b: "Thornpriest", n: "Stag", r: "Treant", p: "Thornling" };
const PATHS: Record<Role, { from: [number, number]; move: [number, number]; take: [number, number] }> = {
  k: { from: [1, 2], move: [2, 1], take: [2, 1] },
  q: { from: [0, 3], move: [3, 0], take: [3, 0] },
  b: { from: [1, 3], move: [4, 0], take: [4, 0] },
  n: { from: [1, 3], move: [3, 2], take: [3, 2] },
  r: { from: [0, 2], move: [4, 2], take: [4, 2] },
  p: { from: [2, 2], move: [3, 2], take: [3, 1] },
};
const DUR: Record<Role, [number, number]> = { k: [1.9, 3.2], q: [1.9, 3.4], b: [2.0, 3.0], n: [1.9, 3.0], r: [2.2, 3.4], p: [1.5, 2.5] };

export function thornAction(role: Role, kind: Kind): Action {
  const { from, move, take } = PATHS[role];
  return { role, kind, from, to: kind === "move" ? move : take, dur: DUR[role][kind === "move" ? 0 : 1], label: `${NAMES[role]} ${kind === "move" ? "moves" : "takes"}` };
}

/** The frame of an action at time t (seconds). */
export function thornFrame(a: Action, t: number): Frame {
  const [fx0, fy0] = a.from;
  const [tx, ty] = a.to;
  const take = a.kind === "take";
  const face = 1;
  const fx: Fx[] = [];
  const at = (u: number) => [mix(fx0, tx, u), mix(fy0, ty, u)] as const;
  let mover = actor(fx0, fy0, { face });
  let victim: Actor | null = take ? actor(tx, ty, { face: -1 }) : null;
  /** the victim reels at the blow, then goes down in `mode` */
  const hit = (from: number, to: number, mode: Mode, o: Partial<Actor> = {}): Actor => {
    const reel = seg(t, from, from + 0.3);
    return actor(tx, ty, {
      face: -1,
      mode: t > from + 0.2 ? mode : "normal",
      p: seg(t, from + 0.2, to),
      anim: t <= from ? "idle" : t < from + 0.3 ? "hit" : "die",
      ap: t < from + 0.3 ? reel : seg(t, from + 0.3, to),
      ...o,
    });
  };

  switch (a.role) {
    case "p": {
      if (!take) {
        const u = seg(t, 0.15, 1.2);
        const [x, y] = at(smooth(u));
        mover = actor(x, y, { face, lift: 0.04 * Math.abs(Math.sin(u * Math.PI * 2)), anim: u > 0 && u < 1 ? "walk" : "idle" });
      } else {
        const u = smooth(seg(t, 0.15, 0.85));
        const u3 = smooth(seg(t, 1.9, 2.3));
        const [x0, y0] = at(0.6);
        const x = mix(mix(fx0, x0, u), tx, u3);
        const y = mix(mix(fy0, y0, u), ty, u3);
        const striking = t > 0.9 && t < 1.7;
        mover = actor(x, y, { face, anim: striking ? "attack" : (u > 0 && u < 1) || (u3 > 0 && u3 < 1) ? "walk" : "idle", ap: seg(t, 0.9, 1.7) });
        if (t > 1.2 && t < 1.55) fx.push({ kind: "slash", x: tx, y: ty, lift: 0.45, p: seg(t, 1.2, 1.55) });
        // thorns rise round the victim and pull it under the board
        if (t > 1.3 && t < 2.3) fx.push({ kind: "thorns", x: tx, y: ty, p: seg(t, 1.3, 2.3) });
        victim = hit(1.3, 2.2, "sink");
        if (t > 2.35) victim = null;
      }
      break;
    }
    case "n": {
      // two bounds toward the victim's side of the board, flowers where it lands
      const mid: [number, number] = [fx0 + (tx - fx0) * 0.5, fy0 + (ty - fy0) * 0.6];
      const hop = (u: number) => 0.5 * Math.sin(Math.PI * u);
      const gallop = (u1: number, u2: number) => (u1 > 0 && u1 < 1 ? "walk" : u2 > 0 && u2 < 1 ? "walk" : "idle");
      const u1 = smooth(seg(t, 0.2, 0.9));
      if (t > 0.88 && t < 1.5) fx.push({ kind: "flowers", x: mid[0], y: mid[1], p: seg(t, 0.88, 1.5) });
      if (!take) {
        const u2 = smooth(seg(t, 0.95, 1.65));
        const x = u2 > 0 ? mix(mid[0], tx, u2) : mix(fx0, mid[0], u1);
        const y = u2 > 0 ? mix(mid[1], ty, u2) : mix(fy0, mid[1], u1);
        mover = actor(x, y, { face, lift: u2 > 0 ? hop(u2) : hop(u1), tilt: u2 > 0 ? -0.15 * Math.sin(Math.PI * u2) : 0.15 * Math.sin(Math.PI * u1), anim: gallop(u1, u2) });
        if (t > 0.88 && t < 1.2) fx.push({ kind: "dust", x: mid[0], y: mid[1], p: seg(t, 0.88, 1.2) });
        if (t > 1.6 && t < 2.1) fx.push({ kind: "flowers", x: tx, y: ty, p: seg(t, 1.6, 2.1) });
        if (t > 1.6 && t < 1.95) fx.push({ kind: "dust", x: tx, y: ty, p: seg(t, 1.6, 1.95) });
      } else {
        // the second bound ends beside the victim; the stag rears, charges and tosses it up
        const near: [number, number] = [tx - 0.95, ty];
        const u2 = smooth(seg(t, 0.95, 1.55));
        const u3 = smooth(seg(t, 2.35, 2.85));
        let x = u2 > 0 ? mix(mid[0], near[0], u2) : mix(fx0, mid[0], u1);
        let y = u2 > 0 ? mix(mid[1], near[1], u2) : mix(fy0, mid[1], u1);
        x = mix(x, tx, u3);
        y = mix(y, ty, u3);
        const striking = t > 1.6 && t < 2.35;
        mover = actor(x, y, {
          face,
          lift: u2 > 0 && u2 < 1 ? hop(u2) : u2 === 0 ? hop(u1) : 0,
          anim: striking ? "attack" : gallop(u1, u2) !== "idle" || u3 > 0 ? "walk" : "idle",
          ap: seg(t, 1.6, 2.35),
        });
        if (t > 1.5 && t < 1.85) fx.push({ kind: "dust", x: near[0], y: near[1], p: seg(t, 1.5, 1.85) });
        // tossed by the antlers: up and over, bursting into leaves at the top
        const toss = seg(t, 2.0, 2.7);
        victim = hit(1.95, 2.8, "shatter", { lift: 1.6 * Math.sin(Math.PI * Math.min(1, toss) * 0.85) + 0.05, tilt: -1.5 * toss, x: tx + 0.5 * toss, p: seg(t, 2.4, 2.8) });
        victim.mode = t > 2.4 ? "shatter" : "normal";
        if (t > 2.35 && t < 3.0) fx.push({ kind: "leaves", x: tx + 0.45, y: ty, lift: 1.4, p: seg(t, 2.35, 3.0) });
        if (t > 2.8) victim = null;
        if (t > 2.35 && t < 2.8) fx.push({ kind: "flash", x: tx + 0.4, y: ty, p: seg(t, 2.35, 2.8) });
      }
      break;
    }
    case "b": {
      // sinks into the board, runs under it as a heave of earth and rises at the end
      const down = seg(t, 0.45, 0.95);
      const run = seg(t, 0.95, take ? 1.75 : 1.45);
      const up = seg(t, take ? 1.9 : 1.5, take ? 2.5 : 2.0);
      const cast = seg(t, 0, 0.5);
      if (t < 0.5) mover = actor(fx0, fy0, { face, anim: "cast", ap: cast });
      else if (t < 0.95) mover = actor(fx0, fy0, { face, mode: "sink", p: down, anim: "idle" });
      else if (t < (take ? 1.9 : 1.5)) mover = actor(tx, ty, { mode: "hidden" });
      else mover = actor(tx, ty, { face, mode: up < 1 ? "sink" : "normal", p: 1 - up, anim: up < 1 ? "idle" : "cast", ap: 0.9 });
      if (t < 0.7) fx.push({ kind: "leaves", x: fx0, y: fy0, lift: 0.5, p: seg(t, 0.3, 0.7) });
      if (t > 0.45 && t < 1.0) fx.push({ kind: "dust", x: fx0, y: fy0, p: seg(t, 0.45, 1.0) });
      if (t >= 0.95 && t < (take ? 1.9 : 1.5)) fx.push({ kind: "mound", x: fx0, y: fy0, x2: tx, y2: ty, p: run });
      if (t > (take ? 1.9 : 1.5) && t < (take ? 2.7 : 2.2)) {
        fx.push({ kind: "dust", x: tx, y: ty, p: seg(t, take ? 1.9 : 1.5, take ? 2.7 : 2.2) });
        fx.push({ kind: "leaves", x: tx, y: ty, lift: 0.6, p: seg(t, take ? 1.95 : 1.55, take ? 2.7 : 2.2) });
      }
      if (take) {
        // thorns pull the victim under as the heave reaches it
        if (t > 1.45 && t < 2.45) fx.push({ kind: "thorns", x: tx, y: ty, p: seg(t, 1.45, 2.45) });
        victim = hit(1.5, 2.4, "sink");
        if (t > 2.5) victim = null;
      }
      break;
    }
    case "r": {
      // a slow stomp; to take, he slams both fists on the piece and flattens it
      const step = (u: number) => (u > 0 && u < 1 ? Math.abs(Math.sin(u * Math.PI * 4)) : 0);
      if (!take) {
        const u = smooth(seg(t, 0.2, 1.9));
        const [x, y] = at(u);
        mover = actor(x, y, { face, anim: u > 0 && u < 1 ? "walk" : "idle" });
        for (const k of [0.25, 0.5, 0.75]) if (Math.abs(u - k) < 0.05) fx.push({ kind: "dust", x, y, p: 0.5 });
        void step;
      } else {
        const near: [number, number] = [tx - 1.0, ty];
        const u = smooth(seg(t, 0.2, 1.3));
        const u3 = smooth(seg(t, 2.6, 3.2));
        const x = mix(mix(fx0, near[0], u), tx, u3);
        const y = mix(mix(fy0, near[1], u), ty, u3);
        const slamming = t > 1.35 && t < 2.35;
        mover = actor(x, y, { face, anim: slamming ? "attack" : (u > 0 && u < 1) || (u3 > 0 && u3 < 1) ? "walk" : "idle", ap: seg(t, 1.35, 2.35) });
        // the fists land at about 62% of the slam
        const land = 1.35 + 0.62;
        if (t > land - 0.05 && t < land + 0.6) fx.push({ kind: "shock", x: tx - 0.2, y: ty, p: seg(t, land - 0.05, land + 0.6) });
        if (t > land - 0.05 && t < land + 0.9) fx.push({ kind: "leaves", x: tx, y: ty, lift: 0.3, p: seg(t, land - 0.05, land + 0.9) });
        victim = t < land ? actor(tx, ty, { face: -1, anim: t > land - 0.5 ? "hit" : "idle", ap: 0.2 }) : actor(tx, ty, { face: -1, mode: "squash", p: seg(t, land, land + 0.18) });
        if (t > land + 1.0) victim = null;
      }
      break;
    }
    case "q": {
      // she walks on a carpet of vines that grows beside her and withers behind
      const grow = seg(t, 0.1, take ? 1.0 : 1.2);
      const wither = seg(t, take ? 2.8 : 1.6, take ? 3.4 : 2.0);
      if (!take) {
        const u = smooth(seg(t, 0.2, 1.5));
        const [x, y] = at(u);
        mover = actor(x, y, { face, tilt: 0.05 * Math.sin(u * 9) * Math.sin(Math.PI * u), anim: u > 0 && u < 1 ? "walk" : "idle" });
        fx.push({ kind: "vines", x: fx0, y: fy0, x2: tx, y2: ty, p: grow * (1 - wither) });
        for (const k of [0.3, 0.6, 0.9]) if (Math.abs(u - k) < 0.04) fx.push({ kind: "flowers", x, y, p: 0.4 });
      } else {
        // she walks to the piece, casts, and a flytrap flower swallows it; then she walks on
        const stop = 0.82;
        const u = smooth(seg(t, 0.2, 0.9)) * stop + smooth(seg(t, 2.2, 2.9)) * (1 - stop);
        const [x, y] = at(u);
        const casting = t > 0.9 && t < 1.9;
        mover = actor(x, y, { face, anim: casting ? "cast" : u > 0 && u < 1 ? "walk" : "idle", ap: seg(t, 0.9, 1.9) });
        fx.push({ kind: "vines", x: fx0, y: fy0, x2: tx, y2: ty, p: Math.min(1, grow * 1.3) * (1 - wither) });
        if (t > 1.05 && t < 2.6) fx.push({ kind: "trap", x: tx, y: ty, p: seg(t, 1.05, 2.6) });
        victim = hit(1.3, 1.95, "swallow");
        if (t > 2.0) victim = null;
      }
      break;
    }
    case "k": {
      if (!take) {
        const u = smooth(seg(t, 0.25, 1.55));
        const [x, y] = at(u);
        mover = actor(x, y, { face, lift: 0.02, tilt: 0.04 * Math.sin(Math.PI * u), anim: u > 0 && u < 1 ? "walk" : "idle" });
        for (const k of [0.3, 0.6, 0.9]) if (Math.abs(u - k) < 0.04) fx.push({ kind: "flowers", x, y, p: 0.4 });
      } else {
        // he stops short, slams the staff on the ground; a tree grows through the piece, which turns to wood and falls to leaves
        const stop = 0.55;
        const u = smooth(seg(t, 0.2, 0.9)) * stop + smooth(seg(t, 2.35, 3.0)) * (1 - stop);
        const [x, y] = at(u);
        const casting = t > 0.85 && t < 1.9;
        mover = actor(x, y, { face, anim: casting ? "cast" : u > 0 && u < 1 ? "walk" : "idle", ap: seg(t, 0.85, 1.9) });
        if (t > 1.3 && t < 1.55) fx.push({ kind: "shock", x: mix(fx0, tx, stop), y: mix(fy0, ty, stop), p: seg(t, 1.3, 1.55) });
        if (t > 1.3 && t < 2.6) fx.push({ kind: "tree", x: tx, y: ty, p: seg(t, 1.3, 2.6) });
        if (t > 2.0 && t < 2.8) fx.push({ kind: "leaves", x: tx, y: ty, lift: 1.0, p: seg(t, 2.0, 2.8) });
        victim = hit(1.35, 2.4, "wood");
        if (t > 2.45) victim = null;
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

/** One animation on its own, looped. */
export function thornSolo(role: Role, anim: Actor["anim"], t: number): Frame {
  const len: Record<Actor["anim"], number> = { idle: 2.6, walk: 1.6, attack: 1.4, cast: 1.6, hit: 0.7, die: 1.4, win: 1.4 };
  const loop = anim === "idle" || anim === "walk";
  const ph = (t % (len[anim] + (loop ? 0 : 0.6))) / len[anim];
  const x = anim === "walk" ? 1.5 + ((t * 0.9) % 3) : 2.5;
  return { mover: actor(x, 2, { anim, ap: Math.min(1, ph) }), victim: null, fx: [] };
}

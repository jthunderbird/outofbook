// The Thornwood's animation clips. The humanoids (the Elder Oak king, Dryad queen,
// Thornpriest bishop and Thornling pawn) and the Great Stag stand on the same joints
// as the Stormcourt's figures, so they move with the same clips (a tree-king raising
// his staff to slam it down is a king raising his staff); only the Treant rook, a walking
// tree with legs and arms where the Stormcourt's is a tower, has clips of its own: a
// slow stomp, and two fists raised overhead and brought down.
import type { Anim } from "../action";
import { CLIPS, hitH, idleH, key, walkH, winH, dieH, type Clip } from "../clips";
import type { Role } from "../palettes";
import type { Moves } from "../sprites";

const sin = Math.sin;
const cos = Math.cos;
const PI = Math.PI;

/** A slow, heavy stomp: the whole trunk sways onto each foot and the arms hang and swing wide. */
const treantWalk = (t: number) => {
  const f = t * 2 * PI * 0.9;
  const s = sin(f);
  const c = cos(f);
  return {
    ...walkH(t * (0.9 / 1.35), 0.8),
    root: [0, -Math.abs(s) * 0.025, s * 0.012] as [number, number, number],
    pelvis: [0, s * 0.08, c * 0.07] as [number, number, number],
    spine: [0.05, -s * 0.1, -c * 0.05] as [number, number, number],
    uaR: [0.45 * s, 0, -0.35] as [number, number, number],
    uaL: [-0.45 * s, 0, 0.35] as [number, number, number],
    faR: [-0.5, 0, 0] as [number, number, number],
    faL: [-0.5, 0, 0] as [number, number, number],
  };
};

const TREANT: Record<Anim, Clip> = {
  idle: (_ap, t) => ({
    ...idleH(t),
    spine: [sin(t * 0.9) * 0.02, sin(t * 0.5) * 0.04, 0],
    uaL: [0.05, 0, 0.3],
    uaR: [0.05, 0, -0.3],
    faL: [-0.35, 0, 0],
    faR: [-0.35, 0, 0],
  }),
  walk: (_ap, t) => treantWalk(t),
  // both fists up and back, a pause at the top, then down hard with the whole trunk behind them
  attack: (ap) => {
    const arm = key(ap, [
      [0, 0.1],
      [0.35, -2.9],
      [0.5, -2.9],
      [0.62, -0.3],
      [0.8, -0.2],
      [1, 0.1],
    ]);
    const lean = key(ap, [
      [0, 0],
      [0.35, -0.4],
      [0.5, -0.45],
      [0.62, 0.65],
      [0.8, 0.5],
      [1, 0],
    ]);
    return {
      root: [
        0,
        -key(ap, [
          [0, 0],
          [0.5, 0],
          [0.62, 0.05],
          [1, 0],
        ]),
        0,
      ],
      spine: [lean, 0, 0],
      chest: [lean * 0.5, 0, 0],
      head: [-lean * 0.6, 0, 0],
      uaL: [arm, 0, 0.15],
      uaR: [arm, 0, -0.15],
      faL: [-0.2, 0, 0],
      faR: [-0.2, 0, 0],
      thL: [-0.2 - lean * 0.2, 0, 0],
      thR: [-0.1, 0, 0],
    };
  },
  cast: (ap, t) => TREANT.attack(ap, t),
  hit: (ap, t) => hitH(ap, t),
  die: (ap) => dieH(ap),
  win: (ap, t) => ({
    ...winH(ap, t),
    uaL: [
      -key(ap, [
        [0, 0.4],
        [0.4, 2.6],
        [1, 2.4],
      ]),
      0,
      0.2,
    ],
    faL: [-0.3, 0, 0],
    head: [-0.3, 0, 0],
  }),
};

export const THORN_CLIPS: Record<Role, Record<Anim, Clip>> = { ...CLIPS, r: TREANT };

export const THORN_MOVES: Moves = {
  clips: THORN_CLIPS,
  anims: {
    k: ["idle", "walk", "cast", "hit", "die", "win"],
    q: ["idle", "walk", "cast", "hit", "die", "win"],
    b: ["idle", "walk", "cast", "hit", "die", "win"],
    n: ["idle", "walk", "attack", "hit", "die", "win"],
    r: ["idle", "walk", "attack", "hit", "die", "win"],
    p: ["idle", "walk", "attack", "hit", "die", "win"],
  },
  cycle: { k: 1.1, q: 1.35, b: 1.35, n: 1.5, r: 0.9, p: 1.35 },
};

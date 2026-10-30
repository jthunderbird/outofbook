// The Stormcourt's animation clips, shared by the 3D rigs and the 2D sprites: a clip
// maps a joint to its rotation about the sideways axis (radians), so a joint
// swings a hanging limb forward when negative and leans an upright bone
// forward when positive, and the same numbers pose a 3D skeleton or a flat
// side-view one.
import type { Anim } from "./action";
import type { Role } from "./palettes";

// ------------------------------------------------------------- animation
// Each role has a clip for every animation: idle, walk (or glide, or gallop),
// attack or cast, hit, die and win. A clip maps a joint to its rotation (radians;
// negative swings a hanging limb forward, positive a limb that points up forward),
// "root" nudges the pelvis, and a "name:s" key scales a joint (an orb flaring).
export type Pose = Record<string, [number, number, number]>;
const sin = Math.sin;
const cos = Math.cos;
const PI = Math.PI;
export const mx = Math.max;
export const lerp = (a: number, b: number, v: number) => a + (b - a) * v;
export const key = (u: number, pts: [number, number][]) => {
  if (u <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    if (u <= pts[i][0]) {
      const v = (u - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]);
      return lerp(pts[i - 1][1], pts[i][1], v * v * (3 - 2 * v));
    }
  }
  return pts[pts.length - 1][1];
};
export type Clip = (ap: number, t: number) => Pose;

/** The shared humanoid rest: breathing, a looking head, the cloth settling. */
export const idleH = (t: number): Pose => ({
  root: [0, sin(t * 1.6) * 0.006, 0],
  spine: [sin(t * 1.6) * 0.015, 0, 0],
  chest: [sin(t * 1.6 + 0.4) * 0.02, 0, 0],
  head: [sin(t * 1.1) * 0.03, sin(t * 0.7) * 0.12, 0],
  uaL: [0.04 + sin(t * 1.6) * 0.02, 0, 0.06],
  uaR: [0.04 + sin(t * 1.6) * 0.02, 0, -0.06],
  faL: [-0.15, 0, 0],
  faR: [-0.15, 0, 0],
  skirt: [0, 0, sin(t * 1.3) * 0.015],
});
/** A walk or a glide: legs, knees, opposed arms, a hip roll, the head steady. `amp` shrinks it for the robed pieces who float. */
export const walkH = (t: number, amp: number): Pose => {
  const f = t * 2 * PI * 1.35;
  const s = sin(f);
  const c = cos(f);
  return {
    root: [0, cos(f * 2) * 0.02 * amp, 0],
    pelvis: [0, s * 0.1 * amp, c * 0.03 * amp],
    spine: [0.06 * amp, -s * 0.12 * amp, 0],
    chest: [0, -s * 0.1 * amp, 0],
    head: [-0.04 * amp, s * 0.06 * amp, 0],
    thR: [-0.7 * s * amp, 0, 0],
    thL: [0.7 * s * amp, 0, 0],
    shR: [(0.12 + 0.85 * mx(0, c)) * amp, 0, 0],
    shL: [(0.12 + 0.85 * mx(0, -c)) * amp, 0, 0],
    uaR: [0.55 * s * amp, 0, -0.05],
    uaL: [-0.55 * s * amp, 0, 0.05],
    faR: [-(0.3 + 0.25 * mx(0, -s)) * amp, 0, 0],
    faL: [-(0.3 + 0.25 * mx(0, s)) * amp, 0, 0],
    skirt: [0.1 * amp, 0, s * 0.06 * amp],
  };
};
export const hitH = (ap: number, t: number): Pose => {
  const k = 1 - ap;
  return {
    ...idleH(t),
    root: [0, 0, -0.06 * k],
    spine: [-0.4 * k, 0, 0],
    chest: [-0.2 * k, 0, 0],
    head: [-0.45 * k, 0, 0.1 * k],
    uaL: [0.5 * k, 0, 0.5 * k],
    uaR: [0.5 * k, 0, -0.5 * k],
    faL: [-0.4, 0, 0],
    faR: [-0.4, 0, 0],
    skirt: [-0.15 * k, 0, 0],
  };
};
/** Knees buckle, the body folds, then falls back and lies still (the `body` joint tips over). */
export const dieH = (ap: number): Pose => ({
  body: [
    -key(ap, [
      [0, 0],
      [0.45, 0.05],
      [0.9, 1.5],
      [1, 1.5],
    ]),
    0,
    0,
  ],
  root: [
    0,
    -key(ap, [
      [0, 0],
      [0.4, 0.12],
      [1, 0.12],
    ]),
    0,
  ],
  thL: [
    -key(ap, [
      [0, 0],
      [0.4, 0.9],
      [1, 0.4],
    ]),
    0,
    0,
  ],
  thR: [
    -key(ap, [
      [0, 0],
      [0.4, 0.8],
      [1, 0.3],
    ]),
    0,
    0,
  ],
  shL: [
    key(ap, [
      [0, 0],
      [0.4, 1.5],
      [1, 0.6],
    ]),
    0,
    0,
  ],
  shR: [
    key(ap, [
      [0, 0],
      [0.4, 1.4],
      [1, 0.5],
    ]),
    0,
    0,
  ],
  spine: [
    key(ap, [
      [0, 0],
      [0.4, 0.35],
      [1, 0],
    ]),
    0,
    0,
  ],
  head: [
    key(ap, [
      [0, 0],
      [0.4, 0.3],
      [0.9, -0.3],
      [1, -0.2],
    ]),
    0,
    0,
  ],
  uaL: [
    0.3,
    0,
    key(ap, [
      [0, 0.1],
      [1, 1.0],
    ]),
  ],
  uaR: [
    0.3,
    0,
    -key(ap, [
      [0, 0.1],
      [1, 1.0],
    ]),
  ],
  faL: [-0.3, 0, 0],
  faR: [-0.3, 0, 0],
  skirt: [-0.2 * ap, 0, 0],
});
export const winH = (ap: number, t: number): Pose => ({
  ...idleH(t),
  root: [0, 0.03 * sin(ap * PI * 2) ** 2, 0],
  head: [-0.2, 0, 0],
  chest: [-0.12, 0, 0],
  uaR: [
    -key(ap, [
      [0, 0.5],
      [0.4, 2.6],
      [1, 2.4],
    ]),
    0,
    -0.2,
  ],
  faR: [
    -key(ap, [
      [0, 0.5],
      [0.4, 0.3],
      [1, 0.4],
    ]),
    0,
    0,
  ],
});

export const CLIPS: Record<Role, Record<Anim, Clip>> = {
  p: {
    // sword at the ready, forearm up and forward
    idle: (_ap, t) => ({ ...idleH(t), uaR: [-0.7 + sin(t * 1.6) * 0.02, 0, -0.1], faR: [-1.1, 0, 0], uaL: [-0.5, 0, 0.15], faL: [-0.9, 0, 0], plume: [sin(t * 3) * 0.1, 0, 0] }),
    walk: (_ap, t) => ({
      ...walkH(t, 1),
      uaR: [-0.7 + 0.25 * sin(t * 8.5), 0, -0.1],
      faR: [-1.1, 0, 0],
      uaL: [-0.5 - 0.25 * sin(t * 8.5), 0, 0.15],
      faL: [-0.9, 0, 0],
      plume: [0.45 + sin(t * 17) * 0.1, 0, 0],
    }),
    // a five-beat sword stroke: guard, wind-up high behind the head, a cut across with the body behind it, follow-through, recover
    attack: (ap) => ({
      root: [
        0,
        0,
        key(ap, [
          [0, 0],
          [0.5, 0.1],
          [1, 0],
        ]),
      ],
      spine: [
        key(ap, [
          [0, 0],
          [0.3, -0.3],
          [0.5, 0.45],
          [0.8, 0.25],
          [1, 0],
        ]),
        key(ap, [
          [0, 0],
          [0.3, 0.35],
          [0.5, -0.4],
          [1, 0],
        ]),
        0,
      ],
      chest: [
        key(ap, [
          [0, 0],
          [0.3, -0.15],
          [0.5, 0.2],
          [1, 0],
        ]),
        key(ap, [
          [0, 0],
          [0.3, 0.3],
          [0.5, -0.35],
          [1, 0],
        ]),
        0,
      ],
      head: [
        key(ap, [
          [0, 0],
          [0.3, -0.2],
          [0.5, 0.2],
          [1, 0],
        ]),
        0,
        0,
      ],
      uaR: [
        -key(ap, [
          [0, 0.7],
          [0.3, 3.0],
          [0.5, 1.5],
          [0.75, 0.9],
          [1, 0.7],
        ]),
        0,
        -0.1,
      ],
      faR: [
        -key(ap, [
          [0, 1.1],
          [0.3, 0.6],
          [0.5, 0.1],
          [0.75, 0.5],
          [1, 1.1],
        ]),
        0,
        0,
      ],
      uaL: [
        -key(ap, [
          [0, 0.5],
          [0.5, 1.0],
          [1, 0.5],
        ]),
        0,
        0.3,
      ],
      faL: [-0.9, 0, 0],
      thR: [
        -key(ap, [
          [0, 0],
          [0.4, 0.2],
          [0.5, 0.7],
          [1, 0],
        ]),
        0,
        0,
      ],
      shR: [
        key(ap, [
          [0, 0.1],
          [0.5, 0.2],
          [1, 0.1],
        ]),
        0,
        0,
      ],
      thL: [
        key(ap, [
          [0, 0],
          [0.5, 0.4],
          [1, 0],
        ]),
        0,
        0,
      ],
      shL: [
        key(ap, [
          [0, 0.1],
          [0.5, 0.5],
          [1, 0.1],
        ]),
        0,
        0,
      ],
    }),
    cast: (ap, t) => CLIPS.p.idle(ap, t),
    hit: (ap, t) => ({ ...hitH(ap, t), uaR: [-0.4 + 0.6 * (1 - ap), 0, -0.3], faR: [-0.8, 0, 0] }),
    die: (ap) => ({ ...dieH(ap), uaR: [-0.4 - ap * 0.6, 0, -1.0 * ap], faR: [-0.3, 0, 0], uaL: [0.2, 0, 1.0 * ap] }),
    win: (ap, t) => ({
      ...winH(ap, t),
      uaR: [
        -key(ap, [
          [0, 0.7],
          [0.4, 3.0],
          [1, 2.8],
        ]),
        0,
        -0.2,
      ],
      faR: [
        -key(ap, [
          [0, 1.1],
          [0.4, 0.1],
          [1, 0.2],
        ]),
        0,
        0,
      ],
    }),
  },
  k: {
    idle: (_ap, t) => ({ ...idleH(t), "orb:s": [1 + 0.08 * sin(t * 3), 0, 0] }),
    walk: (_ap, t) => ({ ...walkH(t, 0.35), uaR: [-0.25 + 0.05 * sin(t * 7), 0, -0.05], "orb:s": [1 + 0.08 * sin(t * 3), 0, 0] }),
    cast: (ap, t) => ({
      ...idleH(t),
      spine: [
        key(ap, [
          [0, 0],
          [0.4, -0.12],
          [0.75, 0.1],
          [1, 0],
        ]),
        0,
        0,
      ],
      chest: [
        key(ap, [
          [0, 0],
          [0.4, -0.15],
          [1, 0],
        ]),
        0,
        0,
      ],
      head: [
        key(ap, [
          [0, 0],
          [0.5, -0.3],
          [1, 0],
        ]),
        0,
        0,
      ],
      uaR: [
        -key(ap, [
          [0, 0.04],
          [0.3, 1.2],
          [0.7, 1.55],
          [1, 0.3],
        ]),
        0,
        -0.15,
      ],
      faR: [
        -key(ap, [
          [0, 0.15],
          [0.3, 0.35],
          [0.7, 0.1],
          [1, 0.2],
        ]),
        0,
        0,
      ],
      uaL: [
        -key(ap, [
          [0, 0.04],
          [0.4, 0.7],
          [0.7, 0.9],
          [1, 0.1],
        ]),
        0,
        0.5,
      ],
      faL: [-0.5, 0, 0],
      "orb:s": [
        1 +
          key(ap, [
            [0, 0],
            [0.5, 1.6],
            [0.8, 1.3],
            [1, 0.3],
          ]),
        0,
        0,
      ],
    }),
    attack: (ap, t) => CLIPS.k.cast(ap, t),
    hit: hitH,
    die: dieH,
    win: (ap, t) => ({
      ...winH(ap, t),
      "orb:s": [
        1 +
          key(ap, [
            [0, 0],
            [0.4, 1.4],
            [1, 1],
          ]),
        0,
        0,
      ],
    }),
  },
  q: {
    idle: (_ap, t) => ({ ...idleH(t), hair: [sin(t * 2) * 0.06, 0, 0], "fireL:s": [0.001, 0, 0], "fireR:s": [0.001, 0, 0] }),
    walk: (_ap, t) => ({ ...walkH(t, 0.35), hair: [0.25 + sin(t * 8) * 0.1, 0, 0], "fireL:s": [0.001, 0, 0], "fireR:s": [0.001, 0, 0] }),
    cast: (ap, t) => {
      const a = key(ap, [
        [0, 0.1],
        [0.3, 1.2],
        [0.7, 1.55],
        [1, 0.4],
      ]);
      const f = key(ap, [
        [0, 0.01],
        [0.45, 1],
        [0.8, 1.7],
        [1, 0.8],
      ]);
      return {
        ...idleH(t),
        spine: [
          key(ap, [
            [0, 0],
            [0.4, -0.1],
            [0.8, 0.12],
            [1, 0],
          ]),
          0,
          0,
        ],
        head: [
          key(ap, [
            [0, 0],
            [0.5, -0.2],
            [1, 0],
          ]),
          0,
          0,
        ],
        uaL: [-a, 0, 0.18],
        uaR: [-a, 0, -0.18],
        faL: [-0.15, 0, 0],
        faR: [-0.15, 0, 0],
        hair: [sin(t * 4) * 0.1, 0, 0],
        "fireL:s": [f, 0, 0],
        "fireR:s": [f, 0, 0],
      };
    },
    attack: (ap, t) => CLIPS.q.cast(ap, t),
    hit: (ap, t) => ({ ...hitH(ap, t), hair: [0.5 * (1 - ap), 0, 0] }),
    die: dieH,
    win: (ap, t) => ({ ...winH(ap, t), uaL: [-2.2, 0, 0.4], faL: [-0.3, 0, 0], "fireR:s": [1 + sin(t * 8) * 0.2, 0, 0] }),
  },
  b: {
    idle: (_ap, t) => ({ ...idleH(t), earL: [0, 0, sin(t * 2.4) * 0.05], earR: [0, 0, -sin(t * 2.4) * 0.05], "bolt:s": [1 + 0.1 * sin(t * 6), 0, 0] }),
    walk: (_ap, t) => ({ ...walkH(t, 0.35), uaL: [-0.2 + 0.1 * sin(t * 8), 0, 0.05], earL: [0, 0, 0.3], earR: [0, 0, -0.3] }),
    cast: (ap, t) => ({
      ...idleH(t),
      spine: [
        key(ap, [
          [0, 0],
          [0.45, -0.1],
          [1, 0],
        ]),
        0,
        0,
      ],
      head: [
        key(ap, [
          [0, 0],
          [0.5, -0.3],
          [1, -0.05],
        ]),
        0,
        0,
      ],
      uaL: [
        -key(ap, [
          [0, 0.04],
          [0.4, 1.5],
          [0.8, 1.9],
          [1, 0.8],
        ]),
        0,
        0.1,
      ],
      faL: [
        -key(ap, [
          [0, 0.15],
          [0.5, 0.2],
          [1, 0.4],
        ]),
        0,
        0,
      ],
      uaR: [-0.5, 0, -0.35],
      faR: [-0.4, 0, 0],
      "bolt:s": [
        1 +
          key(ap, [
            [0, 0],
            [0.5, 1.3],
            [1, 0.4],
          ]),
        0,
        0,
      ],
      earL: [0, 0, 0.3],
      earR: [0, 0, -0.3],
    }),
    attack: (ap, t) => CLIPS.b.cast(ap, t),
    hit: hitH,
    die: dieH,
    win: (ap, t) => ({ ...winH(ap, t), uaL: [-2.4, 0, 0.1], "bolt:s": [2 + sin(t * 10) * 0.3, 0, 0] }),
  },
  n: {
    idle: (_ap, t) => ({
      pelvis: [sin(t * 1.8) * 0.01, 0, 0],
      chest: [sin(t * 1.8) * 0.01, 0, 0],
      neck1: [sin(t * 1.4) * 0.04, 0, 0],
      neck2: [sin(t * 1.4 + 0.5) * 0.05, 0, 0],
      head: [sin(t * 1.7) * 0.08, sin(t * 0.8) * 0.12, 0],
      tail1: [0, 0, sin(t * 2.3) * 0.12],
      tail2: [0, 0, sin(t * 2.3 - 0.8) * 0.2],
      earL: [sin(t * 3) * 0.1, 0, 0],
      flU: [sin(t * 0.7) * 0.02 - (sin(t * 0.35) > 0.9 ? 0.5 : 0), 0, 0],
    }),
    // a four-beat gallop: forelegs reaching, hindlegs driving, the spine flexing, the neck pumping, the tail streaming
    walk: (_ap, t) => {
      const f = t * 2 * PI * 1.5;
      const leg = (ph: number, front: boolean): [number, number] => {
        const s = sin(f + ph);
        const c = cos(f + ph);
        return front ? [-0.95 * s, (0.15 + 1.2 * mx(0, c)) * 1] : [0.85 * s, 0.1 + 1.1 * mx(0, -c)];
      };
      const fl = leg(0, true);
      const fr = leg(0.7, true);
      const hl = leg(PI + 0.3, false);
      const hr = leg(PI + 1.0, false);
      return {
        root: [0, cos(f * 2) * 0.04, 0],
        pelvis: [sin(f * 2 + 0.6) * 0.07, 0, 0],
        spine: [sin(f * 2 + 1.1) * 0.06, 0, 0],
        chest: [sin(f * 2 + 1.6) * 0.05, 0, 0],
        neck1: [-0.12 + sin(f * 2 + 2.2) * 0.1, 0, 0],
        neck2: [0.1 + sin(f * 2 + 2.8) * 0.1, 0, 0],
        head: [0.1 + sin(f * 2 + 3.2) * 0.08, 0, 0],
        flU: [fl[0], 0, 0],
        flL: [fl[1], 0, 0],
        frU: [fr[0], 0, 0],
        frL: [fr[1], 0, 0],
        hlU: [hl[0], 0, 0],
        hlL: [hl[1], 0, 0],
        hrU: [hr[0], 0, 0],
        hrL: [hr[1], 0, 0],
        tail1: [-0.45 + sin(f * 2) * 0.15, 0, 0],
        tail2: [-0.3 + sin(f * 2 - 1) * 0.25, 0, 0],
        earL: [-0.3, 0, 0],
        earR: [-0.3, 0, 0],
      };
    },
    // rears, strikes with both forelegs, comes down
    attack: (ap) => {
      const rear = key(ap, [
        [0, 0.1],
        [0.3, -0.85],
        [0.55, -0.8],
        [0.8, -0.2],
        [1, 0],
      ]);
      const strike = key(ap, [
        [0, 0],
        [0.3, -0.5],
        [0.52, -1.7],
        [0.7, -0.3],
        [1, 0],
      ]);
      return {
        pelvis: [rear, 0, 0],
        hlU: [-rear * 0.9, 0, 0],
        hrU: [-rear * 0.9, 0, 0],
        hlL: [0.2 - rear * 0.2, 0, 0],
        hrL: [0.2 - rear * 0.2, 0, 0],
        spine: [rear * 0.2, 0, 0],
        flU: [strike, 0, 0],
        frU: [
          key(ap, [
            [0, 0],
            [0.35, -0.5],
            [0.6, -1.6],
            [0.8, -0.3],
            [1, 0],
          ]),
          0,
          0,
        ],
        flL: [
          key(ap, [
            [0, 0],
            [0.3, 1.5],
            [0.55, 0.2],
            [1, 0],
          ]),
          0,
          0,
        ],
        frL: [
          key(ap, [
            [0, 0],
            [0.35, 1.5],
            [0.6, 0.2],
            [1, 0],
          ]),
          0,
          0,
        ],
        neck1: [
          key(ap, [
            [0, 0.2],
            [0.3, -0.3],
            [0.55, 0.3],
            [1, 0],
          ]),
          0,
          0,
        ],
        neck2: [
          key(ap, [
            [0, 0.1],
            [0.3, -0.3],
            [0.55, 0.45],
            [1, 0],
          ]),
          0,
          0,
        ],
        head: [
          key(ap, [
            [0, 0.2],
            [0.3, -0.3],
            [0.55, 0.5],
            [1, 0],
          ]),
          0,
          0,
        ],
        tail1: [-0.5, 0, 0],
        tail2: [-0.4, 0, 0],
      };
    },
    cast: (ap, t) => CLIPS.n.attack(ap, t),
    hit: (ap) => ({
      pelvis: [0.15 * (1 - ap), 0, 0],
      neck1: [-0.4 * (1 - ap), 0, 0],
      neck2: [-0.4 * (1 - ap), 0, 0],
      head: [-0.5 * (1 - ap), 0, 0],
      flU: [-0.5 * (1 - ap), 0, 0],
      tail1: [-0.6 * (1 - ap), 0, 0],
    }),
    // staggers, the knees fold and it falls onto its side
    die: (ap) => ({
      body: [
        0,
        0,
        key(ap, [
          [0, 0],
          [0.4, 0.1],
          [0.85, 1.45],
          [1, 1.5],
        ]),
      ],
      root: [
        0,
        -key(ap, [
          [0, 0],
          [0.4, 0.1],
          [1, 0.1],
        ]),
        0,
      ],
      flU: [
        -key(ap, [
          [0, 0],
          [0.4, 0.6],
          [1, 1.2],
        ]),
        0,
        0,
      ],
      frU: [
        -key(ap, [
          [0, 0],
          [0.4, 0.5],
          [1, 0.9],
        ]),
        0,
        0,
      ],
      flL: [
        key(ap, [
          [0, 0],
          [0.4, 1.6],
          [1, 1.2],
        ]),
        0,
        0,
      ],
      frL: [
        key(ap, [
          [0, 0],
          [0.4, 1.5],
          [1, 1.0],
        ]),
        0,
        0,
      ],
      hlU: [
        key(ap, [
          [0, 0],
          [0.4, 0.5],
          [1, 0.9],
        ]),
        0,
        0,
      ],
      hrU: [
        key(ap, [
          [0, 0],
          [0.4, 0.4],
          [1, 0.7],
        ]),
        0,
        0,
      ],
      neck1: [
        key(ap, [
          [0, 0],
          [0.4, 0.3],
          [1, 0.1],
        ]),
        0,
        0,
      ],
      neck2: [
        key(ap, [
          [0, 0],
          [0.4, 0.3],
          [1, 0.2],
        ]),
        0,
        0,
      ],
      head: [
        key(ap, [
          [0, 0],
          [0.5, -0.4],
          [1, 0.2],
        ]),
        0,
        0,
      ],
    }),
    // rears and tosses its head
    win: (ap, t) => ({ ...CLIPS.n.attack(ap * 0.55, t), head: [-0.4 + 0.2 * sin(ap * 18), 0, 0], neck2: [-0.3, 0, 0] }),
  },
  r: {
    idle: (_ap, t) => ({ crown: [0, sin(t * 0.8) * 0.02, 0], "glow:s": [1 + 0.07 * sin(t * 3), 1, 1 + 0.07 * sin(t * 3)] }),
    walk: (ap, t) => CLIPS.r.idle(ap, t),
    attack: (ap, t) => CLIPS.r.idle(ap, t),
    cast: (ap, t) => CLIPS.r.idle(ap, t),
    hit: (ap, t) => ({
      body: [0, 0, 0.05 * sin(ap * 40) * (1 - ap)],
      crown: [0, 0.1 * sin(ap * 30) * (1 - ap), 0],
      "glow:s": [1.3, 1, 1.3],
      ...{ root: [0, 0, 0] },
      drum: [0, 0, 0.03 * sin(ap * 40 + t) * (1 - ap)],
    }),
    // the crown lifts and tips, the drum slumps
    die: (ap) => ({
      crown: [
        key(ap, [
          [0, 0],
          [1, 0.5],
        ]),
        key(ap, [
          [0, 0],
          [1, 1.2],
        ]),
        key(ap, [
          [0, 0],
          [1, 0.4],
        ]),
      ],
      "drum:s": [1 + 0.1 * ap, 1 - 0.55 * ap, 1 + 0.1 * ap],
      "glow:s": [1 - ap, 1, 1 - ap],
    }),
    win: (ap, t) => ({ crown: [0, sin(ap * 9) * 0.2, 0], "glow:s": [1.6 + 0.2 * sin(t * 10), 1, 1.6 + 0.2 * sin(t * 10)] }),
  },
};

/** A held staff stays upright as the arm lifts: the staff joint turns back by what the arm turned. */
function holdStaff(role: Role, side: "L" | "R", tilt: number) {
  for (const anim of Object.keys(CLIPS[role]) as Anim[]) {
    const orig = CLIPS[role][anim];
    CLIPS[role][anim] = (ap, t) => {
      const p = orig(ap, t);
      const ua = p["ua" + side]?.[0] ?? 0;
      const fa = p["fa" + side]?.[0] ?? 0;
      return { ...p, staff: [-(ua + fa) + tilt, 0, 0] };
    };
  }
}
holdStaff("k", "R", 0.08);
holdStaff("b", "L", 0.08);

// The Stormcourt (king, queen, bishop, knight, rook, pawn) in the three 3D console
// eras. Each piece is a few sculpted shapes with its costume painted into small
// textures (the same artwork at 32, 64 and 256px), the way the real models were
// made, and each is built to read as its chess piece: the king and queen wear
// tall crowns, the bishop a tall pointed hood with pointed ears, the knight is a
// horse, the rook is a broad block, the pawn is small.
import { Group, Vector3 } from "three";
import { Kit, V, type Era3d } from "./kit3d";
import { design, poly, shade } from "./paint";
import { PAL, type Role, type Side } from "./palettes";
import type { Anim } from "./action";
import { CLIPS, type Clip } from "./clips";
import type { Pal } from "./palettes";

export type Build = (K: Kit) => void;
const TAU = Math.PI * 2;
const around = (n: number, r: number, f: (x: number, z: number, a: number, i: number) => void, off = 0) => {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + off;
    f(Math.sin(a) * r, Math.cos(a) * r, a, i);
  }
};
const INK = "#14101c";

// ------------------------------------------------------------------ painting
/** The king's robe: fur collar band, a gold front panel, belt and hem. The front fills the texture. */
function kingRobe(p: Pal, era: Era3d) {
  return design(era, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 128);
    gr.addColorStop(0, p.robe);
    gr.addColorStop(1, p.robe2);
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    for (let x = 2; x < 128; x += 12) {
      g.fillStyle = "rgba(0,0,0,0.12)";
      g.fillRect(x, 0, 4, 128);
    }
    g.fillStyle = p.gold;
    g.fillRect(52, 0, 24, 128);
    g.fillStyle = p.robe;
    for (let y = 20; y < 112; y += 14) {
      poly(g, [
        [64, y],
        [70, y + 7],
        [64, y + 14],
        [58, y + 7],
      ]);
      g.fill();
    }
    g.fillStyle = shade(p.gold, 0.7);
    g.fillRect(0, 62, 128, 8);
    g.fillStyle = p.gold;
    g.fillRect(56, 60, 16, 12);
    g.fillStyle = p.glow;
    g.fillRect(61, 63, 6, 6);
    g.fillStyle = p.gold;
    g.fillRect(0, 112, 128, 16);
    g.fillStyle = p.glow;
    g.beginPath();
    for (let x = 0; x <= 128; x += 6) g.lineTo(x, 120 + (Math.round(x / 6) % 2 ? 4 : -4));
    g.lineWidth = 2;
    g.strokeStyle = p.glow;
    g.stroke();
  });
}

/** The queen's gown: a laced bodice, a V neckline, a gold belt and a long skirt with embroidery and a colored hem. */
function queenGown(p: Pal, era: Era3d) {
  return design(era, (g) => {
    g.fillStyle = p.robe;
    g.fillRect(0, 0, 128, 128);
    const sk = g.createLinearGradient(0, 40, 0, 128);
    sk.addColorStop(0, p.robe);
    sk.addColorStop(1, p.robe2);
    g.fillStyle = sk;
    g.fillRect(0, 44, 128, 84);
    g.fillStyle = p.skin;
    poly(g, [
      [48, 0],
      [80, 0],
      [64, 26],
    ]);
    g.fill();
    g.strokeStyle = p.gold;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(48, 0);
    g.lineTo(64, 26);
    g.lineTo(80, 0);
    g.stroke();
    // lacing
    g.lineWidth = 1.4;
    for (let y = 26; y < 42; y += 5) {
      g.beginPath();
      g.moveTo(58, y);
      g.lineTo(70, y + 5);
      g.moveTo(70, y);
      g.lineTo(58, y + 5);
      g.stroke();
    }
    g.fillStyle = p.gold;
    g.fillRect(0, 42, 128, 7);
    g.fillStyle = p.glow;
    g.fillRect(60, 42, 8, 7);
    // embroidered vertical vines on the skirt
    g.strokeStyle = shade(p.gold, 0.9);
    g.lineWidth = 1.6;
    for (const x of [30, 64, 98]) {
      g.beginPath();
      for (let y = 52; y < 112; y += 4) g.lineTo(x + Math.sin(y * 0.3) * 4, y);
      g.stroke();
    }
    g.fillStyle = p.accent;
    g.fillRect(0, 108, 128, 20);
    g.strokeStyle = p.gold;
    g.lineWidth = 1.8;
    g.beginPath();
    for (let x = 0; x <= 128; x += 8) g.lineTo(x, 112 + (Math.round(x / 8) % 2 ? 6 : 0));
    g.stroke();
  });
}

/** The bishop's robe: long and pale or dark, with gold chevrons and a glowing runic hem. */
function bishopRobe(p: Pal, era: Era3d) {
  return design(era, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 128);
    gr.addColorStop(0, p.robe);
    gr.addColorStop(1, p.robe2);
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    for (let x = 4; x < 128; x += 14) {
      g.fillStyle = "rgba(0,0,0,0.13)";
      g.fillRect(x, 0, 5, 128);
    }
    g.fillStyle = p.gold;
    g.fillRect(0, 0, 128, 10);
    g.fillRect(58, 10, 12, 118);
    g.strokeStyle = p.gold;
    g.lineWidth = 3;
    for (let y = 26; y < 100; y += 16) {
      g.beginPath();
      g.moveTo(26, y);
      g.lineTo(64, y + 14);
      g.lineTo(102, y);
      g.stroke();
    }
    g.fillStyle = p.gold;
    g.fillRect(0, 114, 128, 14);
    g.fillStyle = p.glow;
    for (let x = 6; x < 128; x += 14) g.fillRect(x, 118, 6, 7);
  });
}

/** A hood: the robe's cloth with a dark face opening and two glowing eyes at the front. */
function hood(p: Pal, era: Era3d) {
  return design(era, (g) => {
    g.fillStyle = p.robe;
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = "rgba(0,0,0,0.14)";
    for (let x = 0; x < 128; x += 16) g.fillRect(x, 0, 5, 128);
    g.fillStyle = p.gold;
    g.fillRect(0, 0, 128, 7);
    g.fillStyle = INK;
    g.beginPath();
    g.ellipse(64, 78, 24, 34, 0, 0, 7);
    g.fill();
    g.fillStyle = shade(p.robe2, 0.8);
    g.beginPath();
    g.ellipse(64, 78, 24, 34, 0, Math.PI, Math.PI * 2);
    g.lineWidth = 5;
    g.strokeStyle = p.robe2;
    g.stroke();
    g.fillStyle = p.glow;
    for (const s of [-1, 1]) {
      poly(g, [
        [64 + s * 6, 74],
        [64 + s * 18, 70],
        [64 + s * 18, 80],
      ]);
      g.fill();
    }
    g.strokeStyle = p.gold;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(54, 100);
    g.lineTo(74, 100);
    g.stroke();
  });
}

/** The bishop's mitre: tall, with a gold band, a gold seam up the front and a glowing stone. */
function mitreTex(p: Pal, era: Era3d) {
  return design(era, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 128);
    gr.addColorStop(0, shade(p.robe, 1.05));
    gr.addColorStop(1, p.robe2);
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = p.gold;
    g.fillRect(54, 0, 20, 128);
    g.fillRect(0, 100, 128, 16);
    g.fillRect(0, 0, 128, 8);
    g.fillStyle = p.glow;
    g.beginPath();
    g.arc(64, 60, 9, 0, 7);
    g.fill();
    g.strokeStyle = shade(p.gold, 0.7);
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(54, 20);
    g.lineTo(64, 40);
    g.lineTo(74, 20);
    g.stroke();
  });
}

/** A soldier's tabard, plate edges and a gold lightning emblem. */
function tabard(p: Pal, era: Era3d) {
  return design(era, (g) => {
    g.fillStyle = p.robe;
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = p.armor;
    g.fillRect(0, 0, 128, 18);
    g.fillRect(0, 108, 128, 20);
    g.fillStyle = p.armor2;
    for (const x of [8, 36, 92, 120]) g.fillRect(x, 6, 4, 4);
    g.fillStyle = p.gold;
    g.fillRect(0, 100, 128, 8);
    g.fillStyle = p.gold;
    poly(g, [
      [70, 28],
      [48, 64],
      [62, 64],
      [52, 98],
      [84, 54],
      [68, 54],
      [78, 28],
    ]);
    g.fill();
    g.strokeStyle = p.glow;
    g.lineWidth = 2;
    g.stroke();
  });
}

/** A helmet: plate with a dark visor slit and glowing eyes at the front, a gold brow band. */
function helmet(p: Pal, era: Era3d) {
  return design(era, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 128);
    gr.addColorStop(0, shade(p.armor, 1.1));
    gr.addColorStop(1, p.armor2);
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = INK;
    g.fillRect(30, 62, 68, 16);
    g.fillStyle = p.glow;
    g.fillRect(40, 66, 14, 7);
    g.fillRect(74, 66, 14, 7);
    g.fillStyle = p.gold;
    g.fillRect(0, 48, 128, 7);
    g.fillStyle = p.armor2;
    g.fillRect(62, 80, 4, 40);
    for (let i = 0; i < 4; i++) g.fillRect(36 + i * 20, 90, 3, 3);
  });
}

/** A round shield: gold with a glowing bolt. */
function shieldFace(p: Pal, era: Era3d) {
  return design(era, (g) => {
    g.fillStyle = shade(p.gold, 0.8);
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = p.gold;
    g.beginPath();
    g.arc(64, 64, 52, 0, 7);
    g.fill();
    g.fillStyle = p.robe;
    g.beginPath();
    g.arc(64, 64, 38, 0, 7);
    g.fill();
    g.fillStyle = p.glow;
    poly(g, [
      [70, 34],
      [48, 68],
      [62, 68],
      [54, 96],
      [82, 58],
      [68, 58],
      [78, 34],
    ]);
    g.fill();
  });
}

/** The tower's face: stone courses, a gold band under the crown, an arched door with a glowing gate, slits. */
function towerWall(p: Pal, era: Era3d) {
  return design(era, (g) => {
    const rows = 7;
    const bh = 128 / rows;
    for (let r = 0; r < rows; r++) {
      const off = r % 2 ? 16 : 0;
      for (let b = -1; b < 5; b++) {
        g.fillStyle = shade(p.stone, 0.88 + ((b * 7 + r * 3) % 5) * 0.05);
        g.fillRect(off + b * 32, r * bh, 32, bh);
        g.fillStyle = shade(p.stone, 1.18);
        g.fillRect(off + b * 32, r * bh, 32, 1.6);
        g.fillStyle = shade(p.stone, 0.62);
        g.fillRect(off + b * 32, r * bh + bh - 1.4, 32, 1.4);
        g.fillRect(off + b * 32, r * bh, 1.4, bh);
      }
    }
    g.fillStyle = p.gold;
    g.fillRect(0, 18, 128, 10);
    g.fillStyle = shade(p.gold, 0.7);
    g.fillRect(0, 27, 128, 2);
    // door
    g.fillStyle = INK;
    g.beginPath();
    g.moveTo(40, 128);
    g.lineTo(40, 86);
    g.arc(64, 86, 24, Math.PI, 0);
    g.lineTo(88, 128);
    g.fill();
    g.fillStyle = p.glow;
    g.fillRect(60, 92, 8, 36);
    g.strokeStyle = p.gold;
    g.lineWidth = 3;
    g.beginPath();
    g.arc(64, 86, 25, Math.PI, 0);
    g.stroke();
    // slits and a rune
    g.fillStyle = INK;
    for (const x of [14, 100]) g.fillRect(x, 50, 14, 24);
    g.fillStyle = p.glow;
    for (const x of [18, 104]) g.fillRect(x, 54, 6, 16);
  });
}

// =========================================================================
// Skeletons. Every figure is built from named joints (pelvis, spine, chest, head,
// upper arm and forearm, thigh and shin, and for the horse a neck, tail and
// jointed legs), each a group that pivots at the joint; the animations below
// pose them as keyed clips, the way a production game's characters are.
// =========================================================================
export const hand = (K: Kit, at: ReturnType<typeof V>, size = 1) => {
  const e = K.era;
  if (e === "ps1") K.box(0.07 * size, 0.08 * size, 0.07 * size, K.m(K.pal.skin), at.x, at.y, at.z);
  else K.sph((e === "n64" ? 0.07 : 0.042) * size, e === "n64" ? K.m("#ffffff") : K.m(K.pal.skin), at.x, at.y, at.z);
};
export const glove = (K: Kit, at: ReturnType<typeof V>, size = 1) => {
  if (K.era === "ps1") K.box(0.07 * size, 0.08 * size, 0.07 * size, K.m(K.pal.armor2), at.x, at.y, at.z);
  else K.sph((K.era === "n64" ? 0.07 : 0.045) * size, K.m(K.pal.armor2, { metal: true }), at.x, at.y, at.z);
};
/** An arm with an elbow: upper arm and forearm joints, the hand at the end; `holds` adds what the hand carries. */
export const arm = (
  K: Kit,
  s: number,
  shoulder: ReturnType<typeof V>,
  elbow: ReturnType<typeof V>,
  wrist: ReturnType<typeof V>,
  sleeve: ReturnType<typeof K.m>,
  r: [number, number, number],
  mailed: boolean,
  holds?: () => void,
) => {
  const n = s < 0 ? "L" : "R";
  K.rig("ua" + n, shoulder, () => {
    K.limb(shoulder, elbow, r[0], r[1], sleeve);
    K.sph(r[1] * 1.15, sleeve, elbow.x, elbow.y, elbow.z);
    K.rig("fa" + n, elbow, () => {
      K.limb(elbow, wrist, r[1], r[2], sleeve);
      if (mailed) glove(K, wrist.clone().add(V(0, -0.02, 0.01)));
      else hand(K, wrist.clone().add(V(0, -0.02, 0.01)));
      holds?.();
    });
  });
};

// --------------------------------------------------------------------- king
const king: Build = (K) => {
  const p = K.pal;
  const e = K.era;
  const robe = K.mt(kingRobe(p, e), { sheen: p.glow });
  const fur = K.m(p.trim, { tex: "fur", rep: [3, 1] });
  const gold = K.m(p.gold, { metal: true, tex: "metal" });
  const glow = K.m(p.glow, { glow: true });
  const h = 0.1;
  const big = K.pick(1, 1.45, 1.05);
  const sd = e === "ps2" ? 1 : 0;
  K.rig("body", V(0, 0, 0), () => {
    K.rig("pelvis", V(0, h + 0.42, 0), () => {
      K.rig("skirt", V(0, h + 0.42, 0), () => {
        K.loft(
          [
            { y: 0, rx: 0.3, rz: 0.25, sq: 0.2 },
            { y: 0.22, rx: 0.26, rz: 0.2 },
            { y: 0.46, rx: 0.2, rz: 0.17 },
          ],
          robe,
          { y: h, uvZoom: 2.4, uvClamp: true, folds: [8, 0.04], sub: sd, vMap: [0, 0.56] },
        );
      });
      K.rig("spine", V(0, h + 0.44, 0), () => {
        K.loft(
          [
            { y: 0.42, rx: 0.2, rz: 0.17 },
            { y: 0.55, rx: 0.22, rz: 0.165 },
            { y: 0.7, rx: 0.24, rz: 0.16, sq: 0.4 },
            { y: 0.82, rx: 0.16, rz: 0.12 },
          ],
          robe,
          { y: h, uvZoom: 2.4, uvClamp: true, folds: [8, 0.04], sub: sd, vMap: [0.5, 1] },
        );
        K.rig("chest", V(0, h + 0.66, 0), () => {
          K.loft(
            [
              { y: 0.65, rx: 0.27, rz: 0.2, sq: 0.35 },
              { y: 0.77, rx: 0.34, rz: 0.24, sq: 0.35 },
              { y: 0.9, rx: 0.27, rz: 0.2 },
              { y: 0.93, rx: 0.12, rz: 0.1 },
            ],
            fur,
            { y: h, folds: [10, 0.05] },
          );
          arm(K, -1, V(-0.29, h + 0.72, 0), V(-0.31, h + 0.58, 0.06), V(-0.3, h + 0.45, 0.14), K.m(p.robe), [0.065, 0.055, 0.045], false);
          arm(K, 1, V(0.29, h + 0.72, 0), V(0.31, h + 0.58, 0.06), V(0.3, h + 0.45, 0.14), K.m(p.robe), [0.065, 0.055, 0.045], false, () => {
            // the staff, held in the right hand, with the storm orb
            K.rig("staff", V(0.3, h + 0.45, 0.14), () => {
              K.limb(V(0.38, h - 0.02, 0.16), V(0.38, h + 1.2, 0.16), 0.02, 0.016, gold);
              K.rig("orb", V(0.38, h + 1.28, 0.16), () => {
                K.sph(0.075, glow, 0.38, h + 1.28, 0.16);
                K.halo(p.glow, 0.8, 0.38, h + 1.28, 0.16);
                if (e === "ps2")
                  around(
                    4,
                    0.1,
                    (x, z, a) => K.limb(V(0.38 + x * 0.5, h + 1.28 + Math.cos(a) * 0.05, 0.16 + z * 0.5), V(0.38 + x * 1.7, h + 1.28 + Math.sin(a * 3) * 0.12, 0.16 + z * 1.7), 0.008, 0.003, glow),
                    0.3,
                  );
              });
            });
          });
          const hy = h + 1.02;
          K.rig("head", V(0, hy - 0.1, 0.02), () => {
            K.head(0.12 * big, "human", 0, hy, 0.02);
            K.loft(
              [
                { y: 0, rx: 0.09 * big },
                { y: -0.08, rx: 0.1 * big, rz: 0.06 },
                { y: -0.2, rx: 0.07, rz: 0.05, oz: 0.01 },
                { y: -0.3, rx: 0.012, rz: 0.012, oz: 0.02 },
              ],
              K.m(p.beard, { tex: "fur" }),
              { y: hy - 0.07, z: 0.075 },
            );
            K.cyl(0.13 * big, 0.12 * big, 0.08, gold, 0, hy + 0.1 * big, 0);
            const n = K.pick(4, 5, 7);
            around(n, 0.115 * big, (x, z, _a, i) => {
              const tall = i % 2 ? 0.17 : 0.24;
              K.cone(0.032, tall, gold, x, hy + 0.14 * big + tall / 2, z);
              if (e !== "ps1") K.sph(0.018, glow, x, hy + 0.14 * big + tall + 0.01, z);
            });
            K.sph(0.03, glow, 0, hy + 0.1 * big, 0.125 * big);
          });
        });
      });
    });
  });
};

// -------------------------------------------------------------------- queen
const queen: Build = (K) => {
  const p = K.pal;
  const e = K.era;
  const gown = K.mt(queenGown(p, e), { sheen: p.gold });
  const gold = K.m(p.gold, { metal: true, tex: "metal" });
  const glow = K.m(p.glow, { glow: true });
  const hairM = K.m(p.robe2, { tex: "fur", rep: [2, 1] });
  const big = K.pick(1, 1.4, 1.02);
  const sd = e === "ps2" ? 1 : 0;
  K.rig("body", V(0, 0, 0), () => {
    K.rig("pelvis", V(0, 0.4, 0), () => {
      K.rig("skirt", V(0, 0.4, 0), () => {
        K.loft(
          [
            { y: 0, rx: 0.3, rz: 0.05, oz: -0.32 },
            { y: 0.28, rx: 0.2, rz: 0.04, oz: -0.22 },
            { y: 0.5, rx: 0.1, rz: 0.03, oz: -0.14 },
          ],
          K.m(p.accent, { tex: "cloth", two: true }),
          {},
        );
        K.loft(
          [
            { y: 0, rx: 0.4, rz: 0.31, sq: 0.15 },
            { y: 0.2, rx: 0.3, rz: 0.24 },
            { y: 0.45, rx: 0.15, rz: 0.12 },
          ],
          gown,
          { uvZoom: 2.4, uvClamp: true, folds: [9, 0.045], sub: sd, vMap: [0, 0.55] },
        );
      });
      K.rig("spine", V(0, 0.45, 0), () => {
        K.loft(
          [
            { y: 0.43, rx: 0.15, rz: 0.12 },
            { y: 0.55, rx: 0.14, rz: 0.12 },
            { y: 0.66, rx: 0.2, rz: 0.13, sq: 0.35 },
            { y: 0.8, rx: 0.12, rz: 0.1 },
            { y: 0.85, rx: 0.06, rz: 0.05 },
          ],
          gown,
          { uvZoom: 2.4, uvClamp: true, folds: [9, 0.045], sub: sd, vMap: [0.5, 1] },
        );
        K.rig("chest", V(0, 0.68, 0), () => {
          for (const s of [-1, 1])
            arm(K, s, V(s * 0.19, 0.7, 0.02), V(s * 0.17, 0.58, 0.07), V(s * 0.12, 0.5, 0.2), K.m(p.robe), [0.05, 0.042, 0.034], false, () => {
              K.rig(s < 0 ? "fireL" : "fireR", V(s * 0.12, 0.5, 0.3), () => {
                K.sph(0.08, K.m("#ff7a1a", { glow: true }), s * 0.12, 0.5, 0.3);
                K.sph(0.05, K.m("#ffd23a", { glow: true }), s * 0.12, 0.5, 0.3);
                K.halo("#ff8a30", 0.5, s * 0.12, 0.5, 0.3);
              });
            });
          const hy = 1.0;
          K.rig("head", V(0, hy - 0.1, 0.0), () => {
            const fanM = K.m(p.trim, { tex: "cloth", two: true });
            for (const s of [-1, 1]) {
              K.loft(
                [
                  { y: 0, rx: 0.07, rz: 0.012 },
                  { y: 0.16, rx: 0.1, rz: 0.012 },
                  { y: 0.3, rx: 0.08, rz: 0.01 },
                  { y: 0.36, rx: 0.02, rz: 0.008 },
                ],
                fanM,
                { x: s * 0.15, y: 0.8, z: -0.06, rz: s * -0.5, ry: s * 0.5 },
              );
              K.limb(V(s * 0.12, 0.84, -0.04), V(s * 0.27, 1.12, -0.1), 0.012, 0.01, gold);
            }
            K.rig("hair", V(0, hy, -0.06), () => {
              K.loft(
                [
                  { y: 0.1, rx: 0.14 * big, rz: 0.1 * big, oz: -0.07 },
                  { y: -0.05, rx: 0.15 * big, rz: 0.11 * big, oz: -0.08 },
                  { y: -0.3, rx: 0.12, rz: 0.08, oz: -0.08 },
                  { y: -0.44, rx: 0.03, rz: 0.03, oz: -0.06 },
                ],
                hairM,
                { y: hy, folds: [6, 0.1] },
              );
            });
            K.head(0.115 * big, "human", 0, hy, 0.02, { chin: 0.7 });
            K.cyl(0.125 * big, 0.115 * big, 0.07, gold, 0, hy + 0.1 * big, 0);
            const n = K.pick(3, 5, 5);
            around(
              n,
              0.11 * big,
              (x, z, _a, i) => {
                const tall = i === 0 ? 0.26 : 0.19;
                K.cone(0.034, tall, gold, x, hy + 0.12 * big + tall / 2, z);
                K.sph(0.026, e === "ps1" ? gold : glow, x, hy + 0.12 * big + tall, z);
              },
              Math.PI,
            );
            K.sph(0.026, glow, 0, hy + 0.1 * big, 0.12 * big);
            K.halo(p.glow, 0.3, 0, hy + 0.28, 0);
          });
        });
      });
    });
  });
};

// ------------------------------------------------------------------- bishop
const bishop: Build = (K) => {
  const p = K.pal;
  const e = K.era;
  const robe = K.mt(bishopRobe(p, e), { sheen: p.gold });
  const hoodM = K.mt(hood(p, e));
  const gold = K.m(p.gold, { metal: true, tex: "metal" });
  const glow = K.m(p.glow, { glow: true });
  const sd = e === "ps2" ? 1 : 0;
  K.rig("body", V(0, 0, 0), () => {
    K.rig("pelvis", V(0, 0.4, 0), () => {
      K.rig("skirt", V(0, 0.4, 0), () => {
        K.loft(
          [
            { y: 0, rx: 0.3, rz: 0.24, sq: 0.2 },
            { y: 0.3, rx: 0.23, rz: 0.19 },
            { y: 0.44, rx: 0.21, rz: 0.17 },
          ],
          robe,
          { uvZoom: 2.4, uvClamp: true, folds: [8, 0.04], sub: sd, vMap: [0, 0.56] },
        );
      });
      K.rig("spine", V(0, 0.45, 0), () => {
        K.loft(
          [
            { y: 0.42, rx: 0.21, rz: 0.17 },
            { y: 0.6, rx: 0.21, rz: 0.16 },
            { y: 0.72, rx: 0.25, rz: 0.15, sq: 0.35 },
            { y: 0.78, rx: 0.15, rz: 0.12 },
          ],
          robe,
          { uvZoom: 2.4, uvClamp: true, folds: [8, 0.04], sub: sd, vMap: [0.5, 1] },
        );
        K.rig("chest", V(0, 0.68, 0), () => {
          K.loft(
            [
              { y: 0.64, rx: 0.26, rz: 0.19, sq: 0.3 },
              { y: 0.74, rx: 0.3, rz: 0.21, sq: 0.3 },
              { y: 0.84, rx: 0.2, rz: 0.15 },
            ],
            K.m(p.trim, { tex: "cloth" }),
            {},
          );
          for (const s of [-1, 1])
            arm(K, s, V(s * 0.24, 0.7, 0.02), V(s * 0.24, 0.58, 0.07), V(s * 0.2 + (s < 0 ? -0.08 : 0), 0.5, 0.16), K.m(p.robe), [0.055, 0.048, 0.036], false, () => {
              if (s < 0) {
                K.rig("staff", V(-0.28, 0.5, 0.16), () => {
                  K.limb(V(-0.32, 0.0, 0.14), V(-0.32, 1.0, 0.14), 0.02, 0.016, gold);
                  K.rig("bolt", V(-0.32, 1.0, 0.14), () => {
                    const bolt: [number, number][] = [
                      [0, 0],
                      [0.07, 0.1],
                      [-0.02, 0.12],
                      [0.08, 0.26],
                    ];
                    for (let i = 0; i < bolt.length - 1; i++) K.limb(V(-0.32 + bolt[i][0], 1.0 + bolt[i][1], 0.14), V(-0.32 + bolt[i + 1][0], 1.0 + bolt[i + 1][1], 0.14), 0.016, 0.012, glow);
                    K.halo(p.glow, 0.5, -0.28, 1.15, 0.14);
                  });
                });
              }
            });
          // the head: a short dark cowl under the real piece's tall mitre, long pointed ears
          K.rig("head", V(0, 0.8, 0), () => {
            K.loft(
              [
                { y: 0, rx: 0.17, rz: 0.15 },
                { y: 0.1, rx: 0.16, rz: 0.145 },
                { y: 0.2, rx: 0.12, rz: 0.12, oz: -0.01 },
                { y: 0.27, rx: 0.02, rz: 0.02, oz: -0.04 },
              ],
              hoodM,
              { y: 0.76, uvZoom: 2.2, uvClamp: true, sub: sd },
            );
            K.loft(
              [
                { y: 0, rx: 0.12, rz: 0.085, sq: 0.55 },
                { y: 0.16, rx: 0.125, rz: 0.08, sq: 0.55 },
                { y: 0.32, rx: 0.1, rz: 0.06, sq: 0.55 },
                { y: 0.44, rx: 0.045, rz: 0.035 },
                { y: 0.5, rx: 0.006, rz: 0.006 },
              ],
              K.mt(mitreTex(p, e)),
              { y: 0.98, uvZoom: 2, uvClamp: true, sub: sd },
            );
            K.torus(0.1, 0.014, gold, 0, 0.99, 0.0, Math.PI / 2);
            K.sph(0.026, glow, 0, 1.15, 0.085);
            for (const s of [-1, 1])
              K.rig(s < 0 ? "earL" : "earR", V(s * 0.17, 0.98, 0), () => {
                K.cone(0.04, e === "ps1" ? 0.2 : 0.26, K.m(p.robe), s * 0.2, 0.98, 0.0, 0, 0, s * -1.2);
                if (e !== "ps1") K.limb(V(s * 0.19, 1.0, 0), V(s * 0.34, 1.12, 0), 0.016, 0.006, gold);
              });
            K.torus(0.15, 0.015, gold, 0, 0.9, 0.0, Math.PI / 2);
          });
        });
      });
    });
  });
};

// ------------------------------------------------------------------- knight
const knight: Build = (K) => {
  const p = K.pal;
  const e = K.era;
  const chibi = e === "n64";
  const coat = K.m(p.horse, { tex: "fur", rep: [2, 2] });
  const dark = K.m(p.horse2);
  const gold = K.m(p.gold, { metal: true, tex: "metal" });
  const glow = K.m(p.glow, { glow: true });
  const mane = K.m(p.glow, { glow: true });
  const L = chibi ? 0.82 : 1;
  const top = 0.48 * L + 0.14;
  const chest = V(0, top + 0.02, 0.28);
  const neckBase = chest;
  const neckMid = V(0, top + 0.2, chest.z + 0.07);
  const neckTop = V(0, top + 0.4, chest.z + 0.14);
  const hr = chibi ? 0.115 : 0.088;
  /** a leg of three joints: the upper leg, the knee or hock, the lower leg with its hoof */
  const leg = (s: number, front: boolean, name: string) => {
    const hipZ = front ? chest.z - 0.04 : -0.28;
    const hip = V(s * 0.1, top - (front ? 0.08 : 0.04), hipZ);
    const knee = front ? V(s * 0.1, 0.27 * L, hipZ + 0.03) : V(s * 0.11, 0.25 * L, hipZ - 0.1);
    const hoof = V(s * 0.1, 0.04, hipZ + (front ? 0.04 : 0.0));
    K.rig(name + "U", hip, () => {
      K.limb(hip, knee, front ? 0.065 : 0.08, 0.045, coat, front ? 0.15 : 0.25);
      K.rig(name + "L", knee, () => {
        K.limb(knee, hoof, 0.04, 0.03, coat);
        K.cyl(0.034, 0.042, 0.05, dark, hoof.x, hoof.y - 0.015, hoof.z);
      });
    });
  };
  K.rig("body", V(0, 0, 0), () => {
    K.rig("pelvis", V(0, top, -0.28), () => {
      leg(-1, false, "hl");
      leg(1, false, "hr");
      K.rig("tail1", V(0, top + 0.04, -0.32), () => {
        K.limb(V(0, top + 0.04, -0.32), V(0, top - 0.12, -0.5), 0.06, 0.035, mane);
        K.rig("tail2", V(0, top - 0.12, -0.5), () => K.limb(V(0, top - 0.12, -0.5), V(0, 0.2, -0.62), 0.035, 0.012, mane));
      });
      K.rig("spine", V(0, top, -0.1), () => {
        K.loft(
          [
            { y: -0.36, rx: 0.1, rz: 0.1 },
            { y: -0.24, rx: 0.18, rz: 0.18 },
            { y: 0, rx: 0.2, rz: 0.2 },
            { y: 0.2, rx: 0.19, rz: 0.19 },
            { y: 0.34, rx: 0.14, rz: 0.15 },
            { y: 0.4, rx: 0.02, rz: 0.03 },
          ],
          coat,
          { y: top, rx: Math.PI / 2 },
        );
        K.loft(
          [
            { y: -0.05, rx: 0.14, rz: 0.1 },
            { y: 0.1, rx: 0.2, rz: 0.12 },
            { y: 0.22, rx: 0.12, rz: 0.08 },
          ],
          gold,
          { y: top - 0.12, z: chest.z + 0.06, rx: 0.1 },
        );
        K.loft(
          [
            { y: 0, rx: 0.2, rz: 0.2 },
            { y: 0.13, rx: 0.23, rz: 0.22 },
          ],
          K.m(p.robe, { paint: "barding", tex: "cloth", two: true }),
          { y: top + 0.02, z: -0.06 },
        );
        K.sph(0.026, glow, 0, top + 0.14, -0.06);
        K.rig("chest", V(0, top, 0.2), () => {
          leg(-1, true, "fl");
          leg(1, true, "fr");
          K.rig("neck1", neckBase, () => {
            K.limb(neckBase, neckMid, 0.15, chibi ? 0.12 : 0.1, coat, 0.1);
            const mn = K.pick(2, 3, 5);
            for (let i = 0; i < mn; i++) K.cone(0.045, e === "ps2" ? 0.2 : 0.14, mane, 0, neckBase.y + (i / mn) * 0.2 + 0.05, neckBase.z - 0.05 + i * 0.015, -1.2 + i * 0.1);
            K.rig("neck2", neckMid, () => {
              K.limb(neckMid, neckTop, chibi ? 0.12 : 0.1, chibi ? 0.1 : 0.08, coat);
              const m2 = K.pick(2, 3, 5);
              for (let i = 0; i < m2; i++) K.cone(0.045, e === "ps2" ? 0.18 : 0.13, mane, 0, neckMid.y + (i / m2) * 0.2 + 0.03, neckMid.z - 0.06 - i * 0.01, -1.1 + i * 0.1);
              K.rig("head", V(0, neckTop.y - 0.05, neckTop.z - 0.05), () => {
                K.loft(
                  [
                    { y: -0.2, rx: hr * 0.42, rz: hr * 0.45 },
                    { y: -0.1, rx: hr * 0.62, rz: hr * 0.6 },
                    { y: 0, rx: hr * 0.85, rz: hr * 0.8 },
                    { y: 0.08, rx: hr, rz: hr * 0.95 },
                    { y: 0.14, rx: hr * 0.8, rz: hr * 0.7 },
                    { y: 0.17, rx: 0.01 },
                  ],
                  coat,
                  { y: neckTop.y, z: neckTop.z + 0.04, rx: 1.95 },
                );
                K.sph(hr * 0.4, dark, 0, neckTop.y - 0.09, neckTop.z + 0.22, 1.1, 0.9, 0.9);
                K.box(0.07, 0.2, 0.014, gold, 0, neckTop.y - 0.02, neckTop.z + 0.13, 0.65);
                K.cone(0.04, 0.2, glow, 0, neckTop.y + 0.12, neckTop.z + 0.04, -0.3);
                for (const s of [-1, 1]) {
                  K.rig(s < 0 ? "earL" : "earR", V(s * 0.055, neckTop.y + 0.05, neckTop.z - 0.01), () => K.cone(0.036, 0.15, coat, s * 0.055, neckTop.y + 0.1, neckTop.z - 0.01, -0.15, 0, s * -0.25));
                  K.sph(chibi ? 0.034 : 0.02, K.m(INK, { rough: 0.15 }), s * hr * 0.95, neckTop.y + 0.01, neckTop.z + 0.1);
                }
              });
            });
          });
        });
      });
    });
  });
  if (e === "ps2")
    for (const [x, z] of [
      [0.1, 0.28],
      [-0.1, -0.28],
    ])
      K.halo(p.glow, 0.25, x, 0.06, z);
};

// --------------------------------------------------------------------- rook
const rook: Build = (K) => {
  const p = K.pal;
  const e = K.era;
  const wall = K.mt(towerWall(p, e));
  const stone = K.m(p.stone, { tex: "stone", rep: [4, 1] });
  const stone2 = K.m(p.stone2, { tex: "stone", rep: [4, 1] });
  const gold = K.m(p.gold, { metal: true, tex: "metal" });
  const glow = K.m(p.glow, { glow: true });
  const seg = K.pick(8, 10, 18);
  K.rig("body", V(0, 0, 0), () => {
    // a round, heavy tower: a flared plinth, a thick drum with the door at the front, a gold band, a corbelled crown of big merlons
    K.loft(
      [
        { y: 0, rx: 0.5, rz: 0.5 },
        { y: 0.1, rx: 0.48, rz: 0.48 },
        { y: 0.16, rx: 0.42, rz: 0.42 },
      ],
      stone2,
      { seg },
    );
    K.rig("drum", V(0, 0.14, 0), () => {
      K.loft(
        [
          { y: 0.14, rx: 0.42, rz: 0.42 },
          { y: 0.4, rx: 0.4, rz: 0.4 },
          { y: 0.66, rx: 0.37, rz: 0.37 },
        ],
        wall,
        { seg, uvZoom: 2.6, uvClamp: true, sub: e === "ps2" ? 1 : 0 },
      );
      K.rig("crown", V(0, 0.64, 0), () => {
        K.loft(
          [
            { y: 0.64, rx: 0.37, rz: 0.37 },
            { y: 0.72, rx: 0.46, rz: 0.46 },
            { y: 0.8, rx: 0.48, rz: 0.48 },
          ],
          stone,
          { seg },
        );
        K.torus(0.47, 0.03, gold, 0, 0.7, 0, Math.PI / 2);
        const n = K.pick(6, 8, 10);
        around(n, 0.4, (x, z, a) => K.box(0.22, 0.2, 0.14, stone, x, 0.9, z, 0, a), Math.PI / n);
        if (e !== "ps1")
          K.rig("glow", V(0, 0.8, 0), () => {
            K.cyl(0.3, 0.3, 0.03, glow, 0, 0.8, 0);
            K.halo(p.glow, 0.7, 0, 1.0, 0);
          });
        if (e === "ps2")
          for (let i = 0; i < 4; i++) {
            const a = i * 1.6 + 0.4;
            K.box(0.07, 0.06, 0.06, stone, Math.sin(a) * 0.72, 0.85 + 0.1 * (i % 2), Math.cos(a) * 0.72, a, a, 0);
          }
      });
    });
  });
};

// --------------------------------------------------------------------- pawn
const pawn: Build = (K) => {
  const p = K.pal;
  const e = K.era;
  const tab = K.mt(tabard(p, e));
  const helm = K.mt(helmet(p, e));
  const plate = K.m(p.armor, { metal: true, tex: "metal" });
  const gold = K.m(p.gold, { metal: true, tex: "metal" });
  const glow = K.m(p.glow, { glow: true });
  const big = K.pick(1, 1.25, 1.05);
  K.rig("body", V(0, 0, 0), () => {
    K.rig("pelvis", V(0, 0.3, 0), () => {
      // legs: thigh, knee, shin and boot
      for (const s of [-1, 1])
        K.rig(s < 0 ? "thL" : "thR", V(s * 0.07, 0.3, 0), () => {
          K.limb(V(s * 0.07, 0.3, 0), V(s * 0.07, 0.17, 0.015), 0.065, 0.055, plate);
          K.sph(0.058, plate, s * 0.07, 0.17, 0.015);
          K.rig(s < 0 ? "shL" : "shR", V(s * 0.07, 0.17, 0.015), () => {
            K.limb(V(s * 0.07, 0.17, 0.015), V(s * 0.07, 0.05, 0.0), 0.055, 0.045, plate);
            K.box(0.1, 0.05, 0.15, K.m(p.armor2), s * 0.07, 0.025, 0.04);
          });
        });
      K.rig("spine", V(0, 0.3, 0), () => {
        K.loft(
          [
            { y: 0.26, rx: 0.17, rz: 0.13, sq: 0.3 },
            { y: 0.4, rx: 0.2, rz: 0.14, sq: 0.35 },
            { y: 0.52, rx: 0.15, rz: 0.12 },
          ],
          tab,
          { uvZoom: 2.2, uvClamp: true },
        );
        K.rig("chest", V(0, 0.46, 0), () => {
          for (const s of [-1, 1]) K.sph(0.07, plate, s * 0.2, 0.5, 0, 1.2, 0.8, 1);
          // the shield arm
          arm(K, -1, V(-0.2, 0.5, 0.02), V(-0.21, 0.42, 0.07), V(-0.2, 0.36, 0.12), plate, [0.045, 0.04, 0.034], true, () =>
            K.cyl(0.12, 0.12, 0.03, K.mt(shieldFace(p, e)), -0.22, 0.38, 0.1, Math.PI / 2, 0, 0.4),
          );
          // the sword arm
          arm(K, 1, V(0.2, 0.5, 0.02), V(0.22, 0.42, 0.08), V(0.24, 0.36, 0.14), plate, [0.045, 0.04, 0.034], true, () => {
            const wr = V(0.24, 0.36, 0.14);
            const dir = wr
              .clone()
              .sub(V(0.22, 0.42, 0.08))
              .normalize();
            const tip = wr.clone().addScaledVector(dir, 0.45);
            K.limb(wr, tip, 0.018, 0.01, K.m(p.armor, { metal: true }));
            K.box(0.08, 0.02, 0.03, gold, wr.x, wr.y, wr.z);
            K.sph(0.02, glow, tip.x, tip.y, tip.z);
          });
          const hy = 0.64;
          K.rig("head", V(0, hy - 0.1, 0), () => {
            K.sph(0.13 * big, helm, 0, hy, 0.01, 1, 1.05, 1);
            K.cyl(0.135 * big, 0.135 * big, 0.025, gold, 0, hy + 0.01, 0.01);
            K.cone(0.03, 0.14, K.m(p.accent), 0, hy + 0.17 * big, 0, 0, 0, 0);
            K.rig("plume", V(0, hy + 0.1, -0.02), () => K.box(0.03, 0.12, 0.2, K.m(p.accent), 0, hy + 0.15 * big, -0.02));
          });
        });
      });
    });
  });
};

const BUILD: Record<Role, Build> = { k: king, q: queen, b: bishop, n: knight, r: rook, p: pawn };
const SCALE: Record<Role, number> = { k: 0.9, q: 0.88, b: 0.86, n: 0.9, r: 0.92, p: 0.95 };

export type FigAnim = Anim;
export interface Figure3d {
  root: Group;
  /** Poses the figure: the animation, the clock in seconds (it loops idles and walks), and progress 0..1 through the others. Each console steps its animation at its own frame rate. */
  pose: (anim: FigAnim, tm: number, ap: number) => void;
}

/** A rigged figure from a builder, its palette and its clips: the same for every tribe. */
export function rigFigure(era: Era3d, side: Side, pal: Pal, build: Build, clips: Record<Anim, Clip>, scale: number): Figure3d {
  const K = new Kit(era, pal, side, era !== "ps2");
  build(K);
  for (const g of Object.values(K.parts)) g.userData.rest = g.position.toArray();
  const wrap = new Group();
  wrap.add(K.g);
  wrap.scale.setScalar(scale);
  const rate = era === "ps1" ? 10 : era === "n64" ? 20 : 0;
  const parts = K.parts;
  return {
    root: wrap,
    pose: (anim, tm, ap) => {
      for (const g of Object.values(parts)) {
        g.rotation.set(0, 0, 0);
        g.scale.set(1, 1, 1);
        const rest = g.userData.rest as [number, number, number];
        g.position.set(...rest);
      }
      const q = rate ? 1 / rate : 0;
      const t = q ? Math.floor(tm / q) * q : tm;
      const a = q && anim !== "idle" && anim !== "walk" ? Math.floor(ap / (q * 2.2)) * q * 2.2 : ap;
      const pose = clips[anim](a, t);
      for (const [name, v] of Object.entries(pose)) {
        if (name === "root") {
          const g = parts.pelvis;
          if (g) g.position.add(new Vector3(v[0], v[1], v[2]));
        } else if (name.endsWith(":s")) {
          const g = parts[name.slice(0, -2)];
          if (g) g.scale.set(v[0], v.length > 1 && v[1] !== 0 ? v[1] : v[0], v.length > 2 && v[2] !== 0 ? v[2] : v[0]);
        } else parts[name]?.rotation.set(v[0], v[1], v[2]);
      }
    },
  };
}

export function storm3d(era: Era3d, role: Role, side: Side): Figure3d {
  return rigFigure(era, side, PAL.storm[side], BUILD[role], CLIPS[role], SCALE[role]);
}

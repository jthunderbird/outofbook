// The Thornwood (the Elder Oak king, the Dryad queen, Thornpriest bishop, Great Stag
// knight, Treant rook and Thornling pawn) in the three 3D console eras. Like the
// Stormcourt's, each piece is a few sculpted shapes with its costume painted into small
// textures, built on the same named joints so the clips move them, and each is built to
// read as its chess piece: crowned king and queen, a tall-hooded bishop, a horse-shaped
// knight, a broad tower of a rook and a small foot soldier.
import { V, type Era3d } from "../kit3d";
import { design, poly, shade } from "../paint";
import { PAL, type Pal, type Role, type Side } from "../palettes";
import { arm, rigFigure, type Build, type Figure3d } from "../storm3d";
import { THORN_CLIPS } from "./clips";

const TAU = Math.PI * 2;
const around = (n: number, r: number, f: (x: number, z: number, a: number, i: number) => void, off = 0) => {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + off;
    f(Math.sin(a) * r, Math.cos(a) * r, a, i);
  }
};
const INK = "#14101c";

// ------------------------------------------------------------------ painting
/** The Elder Oak's robe of bark and moss: bark plates, a moss collar and a glowing ring in the trunk. */
function oakBark(p: Pal, era: Era3d) {
  return design(era, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 128);
    gr.addColorStop(0, p.bark);
    gr.addColorStop(1, p.bark2);
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = shade(p.bark2, 0.7);
    for (let x = 4; x < 128; x += 11) g.fillRect(x, 0, 3, 128);
    g.fillStyle = shade(p.bark, 1.2);
    for (let y = 6; y < 128; y += 22) g.fillRect(0, y, 128, 2);
    // moss climbing the hem and the shoulders
    g.fillStyle = p.leaf2;
    for (let x = 0; x < 128; x += 8) g.fillRect(x, 112 - ((x * 7) % 9), 8, 16 + ((x * 7) % 9));
    g.fillStyle = p.leaf;
    for (let x = 3; x < 128; x += 16) g.fillRect(x, 118, 6, 10);
    // a knot with an eye of light in the middle of the chest
    g.fillStyle = INK;
    g.beginPath();
    g.ellipse(64, 56, 13, 17, 0, 0, TAU);
    g.fill();
    g.fillStyle = p.glow;
    g.beginPath();
    g.ellipse(64, 56, 6, 9, 0, 0, TAU);
    g.fill();
  });
}

/** The Dryad's gown: overlapping leaf petals down the skirt, a laced bodice and a hem of blossoms. */
function dryadGown(p: Pal, era: Era3d) {
  return design(era, (g) => {
    g.fillStyle = p.leaf2;
    g.fillRect(0, 0, 128, 128);
    for (let r = 0; r < 6; r++)
      for (let c = -1; c < 7; c++) {
        const x = c * 22 + (r % 2) * 11;
        const y = 36 + r * 14;
        g.fillStyle = (r + c) % 2 ? p.leaf : shade(p.leaf, 0.85);
        poly(g, [
          [x, y],
          [x + 11, y - 12],
          [x + 22, y],
          [x + 11, y + 16],
        ]);
        g.fill();
        g.strokeStyle = shade(p.leaf2, 0.8);
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(x + 11, y - 10);
        g.lineTo(x + 11, y + 12);
        g.stroke();
      }
    // the bodice: bark-brown with a lace
    g.fillStyle = p.bark;
    g.fillRect(0, 0, 128, 36);
    g.strokeStyle = p.petal;
    g.lineWidth = 2;
    for (let y = 4; y < 34; y += 8) {
      g.beginPath();
      g.moveTo(54, y);
      g.lineTo(74, y + 6);
      g.moveTo(74, y);
      g.lineTo(54, y + 6);
      g.stroke();
    }
    // blossoms along the hem
    for (let x = 6; x < 128; x += 16) {
      g.fillStyle = p.petal;
      g.beginPath();
      g.arc(x, 120, 5, 0, TAU);
      g.fill();
      g.fillStyle = p.glow;
      g.beginPath();
      g.arc(x, 120, 2, 0, TAU);
      g.fill();
    }
  });
}

/** The Thornpriest's robe: mossy cloth, bark bands and a thorn pattern. */
function priestRobe(p: Pal, era: Era3d) {
  return design(era, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 128);
    gr.addColorStop(0, p.leaf2);
    gr.addColorStop(1, shade(p.leaf2, 0.55));
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = p.bark;
    g.fillRect(0, 100, 128, 14);
    g.fillRect(0, 54, 128, 8);
    g.fillStyle = p.thorn;
    for (let x = 0; x < 128; x += 16) {
      poly(g, [
        [x, 100],
        [x + 8, 78],
        [x + 16, 100],
      ]);
      g.fill();
    }
    g.fillStyle = p.glow;
    g.fillRect(60, 0, 8, 128);
    g.fillStyle = INK;
    g.fillRect(62, 0, 4, 128);
    g.fillStyle = p.bark2;
    g.fillRect(0, 118, 128, 10);
  });
}

/** The hood: dark inside, mossy outside, a seam of thorns. */
function hoodTex(p: Pal, era: Era3d) {
  return design(era, (g) => {
    g.fillStyle = p.leaf2;
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = shade(p.leaf2, 0.7);
    for (let y = 0; y < 128; y += 12) g.fillRect(0, y, 128, 2);
    g.fillStyle = p.thorn;
    for (let y = 8; y < 128; y += 26) {
      poly(g, [
        [60, y],
        [68, y + 8],
        [60, y + 16],
      ]);
      g.fill();
    }
  });
}

/** The tall mitre, a crown of twigs and thorns drawn on a cone. */
function branchMitre(p: Pal, era: Era3d) {
  return design(era, (g) => {
    g.fillStyle = p.bark;
    g.fillRect(0, 0, 128, 128);
    g.strokeStyle = p.bark2;
    g.lineWidth = 6;
    for (let x = 0; x < 128; x += 20) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x + 10, 128);
      g.stroke();
    }
    g.fillStyle = p.thorn;
    for (let y = 10; y < 128; y += 30) {
      poly(g, [
        [20, y],
        [30, y + 12],
        [14, y + 12],
      ]);
      g.fill();
      poly(g, [
        [80, y + 14],
        [90, y + 26],
        [74, y + 26],
      ]);
      g.fill();
    }
    g.fillStyle = p.glow;
    g.fillRect(0, 52, 128, 8);
  });
}

/** The Thornling's bark armor: plated, mossy, with a thorn-stitched belt. */
function thornArmor(p: Pal, era: Era3d) {
  return design(era, (g) => {
    g.fillStyle = p.bark;
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = shade(p.bark, 0.7);
    for (let y = 0; y < 128; y += 24) g.fillRect(0, y, 128, 4);
    for (let x = 0; x < 128; x += 32) g.fillRect(x, 0, 3, 128);
    g.fillStyle = p.leaf;
    g.fillRect(0, 54, 128, 12);
    g.fillStyle = p.thorn;
    for (let x = 4; x < 128; x += 16) {
      poly(g, [
        [x, 66],
        [x + 5, 76],
        [x + 10, 66],
      ]);
      g.fill();
    }
    g.fillStyle = p.glow;
    g.fillRect(58, 88, 12, 12);
  });
}

/** The Thornling's leaf cap. */
function leafCap(p: Pal, era: Era3d) {
  return design(era, (g) => {
    g.fillStyle = p.leaf;
    g.fillRect(0, 0, 128, 128);
    g.strokeStyle = p.leaf2;
    g.lineWidth = 3;
    for (let x = 10; x < 128; x += 24) {
      g.beginPath();
      g.moveTo(x, 0);
      g.quadraticCurveTo(x + 12, 64, x, 128);
      g.stroke();
    }
    g.fillStyle = p.bark;
    g.fillRect(0, 100, 128, 28);
    g.fillStyle = p.thorn;
    for (let x = 6; x < 128; x += 18) {
      poly(g, [
        [x, 100],
        [x + 6, 84],
        [x + 12, 100],
      ]);
      g.fill();
    }
  });
}

/** The Thornling's shield: a big leaf with a vein. */
function leafShieldTex(p: Pal, era: Era3d) {
  return design(era, (g) => {
    g.fillStyle = p.bark2;
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = p.leaf;
    g.beginPath();
    g.moveTo(64, 6);
    g.quadraticCurveTo(124, 40, 64, 122);
    g.quadraticCurveTo(4, 40, 64, 6);
    g.fill();
    g.strokeStyle = p.leaf2;
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(64, 10);
    g.lineTo(64, 118);
    g.stroke();
    for (let y = 30; y < 100; y += 20) {
      g.beginPath();
      g.moveTo(64, y + 14);
      g.lineTo(32, y);
      g.moveTo(64, y + 14);
      g.lineTo(96, y);
      g.stroke();
    }
  });
}

/** The Treant's trunk: deep bark, a mossy skirt of roots and a rune-lit hollow. */
function treantTrunk(p: Pal, era: Era3d) {
  return design(era, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 128);
    gr.addColorStop(0, p.bark);
    gr.addColorStop(1, p.bark2);
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    g.strokeStyle = shade(p.bark2, 0.6);
    g.lineWidth = 3;
    for (let x = 0; x < 128; x += 14) {
      g.beginPath();
      g.moveTo(x, 0);
      g.bezierCurveTo(x + 8, 40, x - 8, 80, x + 4, 128);
      g.stroke();
    }
    g.fillStyle = p.leaf2;
    for (let x = 0; x < 128; x += 10) g.fillRect(x, 0, 10, 6 + ((x * 13) % 14));
    // a doorway in the trunk, lit within
    g.fillStyle = INK;
    g.beginPath();
    g.moveTo(44, 128);
    g.lineTo(44, 80);
    g.arc(64, 80, 20, Math.PI, 0);
    g.lineTo(84, 128);
    g.fill();
    g.fillStyle = p.glow;
    g.fillRect(60, 86, 8, 42);
    g.strokeStyle = p.leaf;
    g.lineWidth = 3;
    g.beginPath();
    g.arc(64, 80, 21, Math.PI, 0);
    g.stroke();
    // a band of leaves around the top, like a tower's battlement
    g.fillStyle = p.leaf;
    for (let x = 0; x < 128; x += 16) g.fillRect(x + 2, 10, 10, 10);
  });
}

// ------------------------------------------------------------------ builders
const king: Build = (K) => {
  const p = K.pal;
  const e = K.era;
  const bark = K.mt(oakBark(p, e), { sheen: p.glow });
  const moss = K.m(p.leaf2, { tex: "leaf", rep: [3, 1] });
  const wood = K.m(p.bark, { tex: "bark", rep: [2, 2] });
  const antler = K.m(p.antler, { tex: "bark" });
  const glow = K.m(p.glow, { glow: true });
  const leaf = K.m(p.leaf, { tex: "leaf" });
  const h = 0.1;
  const big = K.pick(1, 1.4, 1.05);
  const sd = e === "ps2" ? 1 : 0;
  K.rig("body", V(0, 0, 0), () => {
    K.rig("pelvis", V(0, h + 0.42, 0), () => {
      K.rig("skirt", V(0, h + 0.42, 0), () => {
        K.loft(
          [
            { y: 0, rx: 0.3, rz: 0.26, sq: 0.1 },
            { y: 0.22, rx: 0.27, rz: 0.22 },
            { y: 0.46, rx: 0.21, rz: 0.18 },
          ],
          bark,
          { y: h, uvZoom: 2.4, uvClamp: true, folds: [9, 0.07], sub: sd, vMap: [0, 0.56] },
        );
        // roots splaying over the board
        around(K.pick(5, 6, 9), 0.3, (x, z) => K.limb(V(x * 0.8, h + 0.1, z * 0.8), V(x * 1.35, h - 0.005, z * 1.35), 0.04, 0.012, wood), 0.2);
      });
      K.rig("spine", V(0, h + 0.44, 0), () => {
        K.loft(
          [
            { y: 0.42, rx: 0.2, rz: 0.17 },
            { y: 0.55, rx: 0.23, rz: 0.18 },
            { y: 0.7, rx: 0.26, rz: 0.17, sq: 0.4 },
            { y: 0.82, rx: 0.17, rz: 0.13 },
          ],
          bark,
          { y: h, uvZoom: 2.4, uvClamp: true, folds: [9, 0.06], sub: sd, vMap: [0.5, 1] },
        );
        K.rig("chest", V(0, h + 0.66, 0), () => {
          // a collar of moss and shoulder mantle of leaves
          K.loft(
            [
              { y: 0.65, rx: 0.28, rz: 0.21, sq: 0.35 },
              { y: 0.78, rx: 0.36, rz: 0.25, sq: 0.35 },
              { y: 0.9, rx: 0.28, rz: 0.2 },
              { y: 0.93, rx: 0.12, rz: 0.1 },
            ],
            moss,
            { y: h, folds: [10, 0.07] },
          );
          arm(K, -1, V(-0.31, h + 0.72, 0), V(-0.34, h + 0.58, 0.06), V(-0.32, h + 0.45, 0.15), wood, [0.075, 0.062, 0.05], false);
          arm(K, 1, V(0.31, h + 0.72, 0), V(0.34, h + 0.58, 0.06), V(0.32, h + 0.45, 0.15), wood, [0.075, 0.062, 0.05], false, () => {
            // the staff: a gnarled branch with a glowing seed in its crook
            K.rig("staff", V(0.32, h + 0.45, 0.15), () => {
              K.limb(V(0.4, h - 0.02, 0.17), V(0.4, h + 1.15, 0.17), 0.026, 0.018, wood);
              K.limb(V(0.4, h + 1.05, 0.17), V(0.5, h + 1.25, 0.17), 0.016, 0.01, wood);
              K.limb(V(0.4, h + 1.05, 0.17), V(0.3, h + 1.25, 0.17), 0.016, 0.01, wood);
              K.rig("orb", V(0.4, h + 1.22, 0.17), () => {
                K.sph(0.07, glow, 0.4, h + 1.22, 0.17);
                K.halo(p.glow, 0.8, 0.4, h + 1.22, 0.17);
              });
            });
          });
          const hy = h + 1.02;
          K.rig("head", V(0, hy - 0.1, 0.02), () => {
            K.head(0.125 * big, "treant", 0, hy, 0.02, { noNose: true });
            // a moss beard
            K.loft(
              [
                { y: 0, rx: 0.1 * big },
                { y: -0.08, rx: 0.11 * big, rz: 0.06 },
                { y: -0.2, rx: 0.07, rz: 0.05, oz: 0.01 },
                { y: -0.3, rx: 0.012, rz: 0.012, oz: 0.02 },
              ],
              moss,
              { y: hy - 0.07, z: 0.075 },
            );
            // the crown of antlers, tines and leaves
            K.cyl(0.13 * big, 0.12 * big, 0.06, wood, 0, hy + 0.1 * big, 0);
            for (const s of [-1, 1]) {
              const root = V(s * 0.08, hy + 0.12 * big, 0);
              const top = V(s * 0.22, hy + 0.36, -0.01);
              K.limb(root, top, 0.026, 0.014, antler);
              K.limb(V(s * 0.15, hy + 0.24, 0), V(s * 0.3, hy + 0.3, 0.02), 0.016, 0.008, antler);
              K.limb(V(s * 0.19, hy + 0.32, 0), V(s * 0.17, hy + 0.5, 0.01), 0.014, 0.007, antler);
              K.sph(0.026, glow, s * 0.17, hy + 0.52, 0.01);
            }
            around(K.pick(4, 5, 7), 0.12 * big, (x, z) => K.cone(0.036, 0.13, leaf, x, hy + 0.17 * big, z));
            K.sph(0.03, glow, 0, hy + 0.12 * big, 0.125 * big);
          });
        });
      });
    });
  });
};

const queen: Build = (K) => {
  const p = K.pal;
  const e = K.era;
  const gown = K.mt(dryadGown(p, e), { sheen: p.glow });
  const bark = K.m(p.bark, { tex: "bark" });
  const vine = K.m(p.leaf2, { tex: "leaf" });
  const skin = K.m(p.skin);
  const hair = K.m(p.leaf2, { tex: "leaf", rep: [2, 2] });
  const glow = K.m(p.glow, { glow: true });
  const petal = K.m(p.petal);
  const sd = e === "ps2" ? 1 : 0;
  const big = K.pick(1, 1.45, 1.05);
  K.rig("body", V(0, 0, 0), () => {
    K.rig("pelvis", V(0, 0.4, 0), () => {
      K.rig("skirt", V(0, 0.4, 0), () => {
        K.loft(
          [
            { y: 0, rx: 0.36, rz: 0.3, sq: 0.1 },
            { y: 0.22, rx: 0.25, rz: 0.2 },
            { y: 0.44, rx: 0.19, rz: 0.15 },
          ],
          gown,
          { uvZoom: 2.4, uvClamp: true, folds: [10, 0.05], sub: sd, vMap: [0, 0.56] },
        );
      });
      K.rig("spine", V(0, 0.44, 0), () => {
        K.loft(
          [
            { y: 0.42, rx: 0.19, rz: 0.15 },
            { y: 0.56, rx: 0.17, rz: 0.13 },
            { y: 0.7, rx: 0.2, rz: 0.14, sq: 0.35 },
            { y: 0.78, rx: 0.14, rz: 0.11 },
          ],
          gown,
          { uvZoom: 2.4, uvClamp: true, folds: [8, 0.03], sub: sd, vMap: [0.5, 1] },
        );
        K.rig("chest", V(0, 0.66, 0), () => {
          // a collar of petals fanned behind the head
          K.loft(
            [
              { y: 0.7, rx: 0.2, rz: 0.15, sq: 0.3 },
              { y: 0.76, rx: 0.27, rz: 0.17 },
              { y: 0.82, rx: 0.17, rz: 0.13 },
            ],
            K.m(p.petal, { two: true }),
            { folds: [8, 0.05] },
          );
          for (const s of [-1, 1]) {
            arm(K, s, V(s * 0.22, 0.7, 0.02), V(s * 0.24, 0.58, 0.07), V(s * 0.2 + (s < 0 ? -0.04 : 0.04), 0.48, 0.16), skin, [0.04, 0.034, 0.028], false, () => {
              // a living vine wound round the forearm, a bloom in the hand
              K.limb(V(s * 0.24, 0.57, 0.07), V(s * 0.22, 0.5, 0.14), 0.012, 0.012, vine);
              K.sph(0.032, petal, s * 0.2 + (s < 0 ? -0.04 : 0.04), 0.46, 0.18);
              K.sph(0.016, glow, s * 0.2 + (s < 0 ? -0.04 : 0.04), 0.46, 0.2);
            });
            // orbs of growing light the cast pours out of
            K.rig(s < 0 ? "fireL" : "fireR", V(s * 0.22, 0.46, 0.2), () => {
              K.sph(0.05, glow, s * 0.22, 0.46, 0.22);
              K.halo(p.glow, 0.6, s * 0.22, 0.46, 0.22);
            });
          }
          const hy = 0.92;
          K.rig("hair", V(0, hy, -0.04), () => {
            K.loft(
              [
                { y: 0, rx: 0.1, rz: 0.06 },
                { y: -0.2, rx: 0.13, rz: 0.07 },
                { y: -0.45, rx: 0.11, rz: 0.05 },
                { y: -0.62, rx: 0.02, rz: 0.015 },
              ],
              hair,
              { y: hy, z: -0.1, folds: [6, 0.04] },
            );
          });
          K.rig("head", V(0, hy - 0.1, 0.02), () => {
            K.head(0.115 * big, "human", 0, hy, 0.02, { noEars: e === "ps1" });
            // the flower crown: a ring of blossoms and tall leaves, a bud on the brow
            K.torus(0.12 * big, 0.017, vine, 0, hy + 0.1 * big, 0, Math.PI / 2);
            around(K.pick(5, 6, 8), 0.12 * big, (x, z, _a, i) => {
              K.sph(0.032, petal, x, hy + 0.12 * big, z);
              K.cone(0.026, i % 2 ? 0.2 : 0.14, K.m(p.leaf), x * 0.9, hy + 0.2 * big + (i % 2 ? 0.07 : 0.03), z * 0.9);
            });
            K.sph(0.026, glow, 0, hy + 0.12 * big, 0.125 * big);
          });
        });
      });
    });
  });
  if (K.era === "ps2") K.halo(p.glow, 0.5, 0, 0.9, 0);
  void bark;
};

const bishop: Build = (K) => {
  const p = K.pal;
  const e = K.era;
  const robe = K.mt(priestRobe(p, e), { sheen: p.glow });
  const hoodM = K.mt(hoodTex(p, e));
  const wood = K.m(p.bark, { tex: "bark" });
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
        // roots curling out from under the hem
        around(K.pick(4, 5, 7), 0.28, (x, z) => K.limb(V(x, 0.03, z), V(x * 1.4, 0.0, z * 1.4), 0.032, 0.01, wood), 0.4);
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
            K.m(p.bark, { tex: "bark" }),
            {},
          );
          for (const s of [-1, 1])
            arm(K, s, V(s * 0.24, 0.7, 0.02), V(s * 0.24, 0.58, 0.07), V(s * 0.2 + (s < 0 ? -0.08 : 0), 0.5, 0.16), K.m(p.leaf2, { tex: "cloth" }), [0.055, 0.048, 0.036], false, () => {
              if (s < 0) {
                // a twisted branch staff with a thorn crystal that flares when it casts
                K.rig("staff", V(-0.28, 0.5, 0.16), () => {
                  K.limb(V(-0.32, 0.0, 0.14), V(-0.32, 1.0, 0.14), 0.024, 0.016, wood);
                  K.limb(V(-0.32, 0.9, 0.14), V(-0.4, 1.06, 0.14), 0.014, 0.008, wood);
                  K.rig("bolt", V(-0.32, 1.0, 0.14), () => {
                    K.cone(0.05, 0.22, glow, -0.32, 1.12, 0.14, 0, 0, 0);
                    K.halo(p.glow, 0.5, -0.32, 1.14, 0.14);
                  });
                });
              }
            });
          K.rig("head", V(0, 0.8, 0), () => {
            // a mossy cowl under the tall mitre of twigs and thorns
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
            K.sph(0.07, K.m("#14101c"), 0, 0.88, 0.095, 1, 1.2, 0.8);
            K.sph(0.014, glow, -0.03, 0.89, 0.15);
            K.sph(0.014, glow, 0.03, 0.89, 0.15);
            K.loft(
              [
                { y: 0, rx: 0.12, rz: 0.085, sq: 0.55 },
                { y: 0.16, rx: 0.125, rz: 0.08, sq: 0.55 },
                { y: 0.32, rx: 0.1, rz: 0.06, sq: 0.55 },
                { y: 0.44, rx: 0.045, rz: 0.035 },
                { y: 0.5, rx: 0.006, rz: 0.006 },
              ],
              K.mt(branchMitre(p, e)),
              { y: 0.98, uvZoom: 2, uvClamp: true, sub: sd },
            );
            K.sph(0.026, glow, 0, 1.15, 0.085);
            // thorns around the mitre's band and long pointed ears
            around(K.pick(4, 5, 7), 0.11, (x, z) => K.cone(0.016, 0.1, K.m(p.thorn), x, 1.05, z, 0, 0, 0));
            for (const s of [-1, 1])
              K.rig(s < 0 ? "earL" : "earR", V(s * 0.17, 0.98, 0), () => {
                K.cone(0.04, e === "ps1" ? 0.2 : 0.26, K.m(p.leaf2), s * 0.2, 0.98, 0.0, 0, 0, s * -1.2);
                if (e !== "ps1") K.limb(V(s * 0.19, 1.0, 0), V(s * 0.34, 1.12, 0), 0.016, 0.006, K.m(p.thorn));
              });
          });
        });
      });
    });
  });
};

const knight: Build = (K) => {
  const p = K.pal;
  const e = K.era;
  const chibi = e === "n64";
  const coat = K.m(p.coat, { tex: "fur", rep: [2, 2] });
  const dark = K.m(p.coat2);
  const antler = K.m(p.antler, { tex: "bark" });
  const glow = K.m(p.glow, { glow: true });
  const mane = K.m(p.leaf, { tex: "leaf" });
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
        K.limb(V(0, top + 0.04, -0.32), V(0, top - 0.06, -0.42), 0.05, 0.035, coat);
        K.rig("tail2", V(0, top - 0.06, -0.42), () => K.cone(0.05, 0.12, K.m(p.antler), 0, top - 0.1, -0.46, -1.5));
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
        // a saddle of moss and blossoms
        K.loft(
          [
            { y: 0, rx: 0.2, rz: 0.2 },
            { y: 0.13, rx: 0.23, rz: 0.22 },
          ],
          K.m(p.leaf2, { tex: "leaf", two: true }),
          { y: top + 0.02, z: -0.06 },
        );
        around(K.pick(3, 4, 6), 0.17, (x, z) => K.sph(0.026, K.m(p.petal), x, top + 0.17, z - 0.06));
        K.rig("chest", V(0, top, 0.2), () => {
          leg(-1, true, "fl");
          leg(1, true, "fr");
          // a pale ruff of fur at the chest
          K.sph(0.11, K.m(p.antler, { tex: "fur" }), 0, top - 0.02, chest.z + 0.1, 1, 1.3, 0.8);
          K.rig("neck1", neckBase, () => {
            K.limb(neckBase, neckMid, 0.15, chibi ? 0.12 : 0.1, coat, 0.1);
            const mn = K.pick(2, 3, 5);
            for (let i = 0; i < mn; i++) K.cone(0.045, e === "ps2" ? 0.2 : 0.14, mane, 0, neckBase.y + (i / mn) * 0.2 + 0.05, neckBase.z - 0.05 + i * 0.015, -1.2 + i * 0.1);
            K.rig("neck2", neckMid, () => {
              K.limb(neckMid, neckTop, chibi ? 0.12 : 0.1, chibi ? 0.1 : 0.08, coat);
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
                // the antlers: a main beam and tines each side, tipped with light
                for (const s of [-1, 1]) {
                  const base = V(s * 0.04, neckTop.y + 0.1, neckTop.z - 0.02);
                  const beam = V(s * 0.12, neckTop.y + 0.3, neckTop.z - 0.1);
                  K.limb(base, beam, 0.02, 0.012, antler);
                  K.limb(V(s * 0.085, neckTop.y + 0.2, neckTop.z - 0.06), V(s * 0.17, neckTop.y + 0.26, neckTop.z + 0.0), 0.012, 0.007, antler);
                  K.limb(beam, V(s * 0.1, neckTop.y + 0.42, neckTop.z - 0.06), 0.012, 0.006, antler);
                  K.limb(beam, V(s * 0.2, neckTop.y + 0.36, neckTop.z - 0.12), 0.011, 0.006, antler);
                  K.sph(0.014, glow, s * 0.1, neckTop.y + 0.43, neckTop.z - 0.06);
                  K.rig(s < 0 ? "earL" : "earR", V(s * 0.055, neckTop.y + 0.05, neckTop.z - 0.01), () => K.cone(0.036, 0.13, coat, s * 0.065, neckTop.y + 0.08, neckTop.z - 0.01, -0.15, 0, s * -0.55));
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

const rook: Build = (K) => {
  const p = K.pal;
  const e = K.era;
  const trunk = K.mt(treantTrunk(p, e), { sheen: p.glow });
  const wood = K.m(p.bark, { tex: "bark", rep: [2, 2] });
  const leaf = K.m(p.leaf, { tex: "leaf" });
  const moss = K.m(p.leaf2, { tex: "leaf" });
  const glow = K.m(p.glow, { glow: true });
  const sd = e === "ps2" ? 1 : 0;
  K.rig("body", V(0, 0, 0), () => {
    K.rig("pelvis", V(0, 0.3, 0), () => {
      // two root legs, thigh and shin, wide and short
      for (const s of [-1, 1])
        K.rig(s < 0 ? "thL" : "thR", V(s * 0.15, 0.3, 0), () => {
          K.limb(V(s * 0.15, 0.3, 0), V(s * 0.17, 0.16, 0.02), 0.11, 0.09, wood);
          K.sph(0.09, wood, s * 0.17, 0.16, 0.02);
          K.rig(s < 0 ? "shL" : "shR", V(s * 0.17, 0.16, 0.02), () => {
            K.limb(V(s * 0.17, 0.16, 0.02), V(s * 0.18, 0.04, 0.0), 0.09, 0.075, wood);
            // gripping roots at the foot
            for (const a of [-0.5, 0, 0.5]) K.limb(V(s * 0.18, 0.04, 0), V(s * 0.18 + Math.sin(a) * 0.1, 0.0, 0.1 * Math.cos(a)), 0.03, 0.012, wood);
          });
        });
      K.rig("spine", V(0, 0.3, 0), () => {
        // the trunk: broad, round like a tower, with the doorway lit in front
        K.loft(
          [
            { y: 0.26, rx: 0.3, rz: 0.26 },
            { y: 0.46, rx: 0.34, rz: 0.29 },
            { y: 0.66, rx: 0.32, rz: 0.28 },
            { y: 0.78, rx: 0.3, rz: 0.26 },
          ],
          trunk,
          { uvZoom: 1.6, uvClamp: true, folds: [10, 0.05], sub: sd },
        );
        K.rig("chest", V(0, 0.66, 0), () => {
          for (const s of [-1, 1]) arm(K, s, V(s * 0.33, 0.72, 0.02), V(s * 0.4, 0.55, 0.06), V(s * 0.4, 0.38, 0.12), wood, [0.085, 0.075, 0.07], false, () => K.sph(0.085, wood, s * 0.4, 0.34, 0.12));
          // the crown: a battlement of stubby branches in leaf, and a face under it
          K.rig("head", V(0, 0.8, 0), () => {
            K.head(0.16, "treant", 0, 0.9, 0.12, { noNose: true, w: 1.05, d: 0.75 });
            K.cyl(0.3, 0.3, 0.07, moss, 0, 0.86, 0);
            around(K.pick(5, 6, 8), 0.26, (x, z, a, i) => {
              K.limb(V(x, 0.88, z), V(x * 1.05, 1.12, z * 1.05), 0.05, 0.04, wood);
              K.sph(0.07, leaf, x * 1.05, 1.16 + (i % 2) * 0.03, z * 1.05);
            });
            K.sph(0.09, leaf, 0, 1.2, 0);
            K.sph(0.025, glow, 0, 1.26, 0);
            K.halo(p.glow, 0.5, 0, 1.2, 0);
          });
        });
      });
    });
  });
};

const pawn: Build = (K) => {
  const p = K.pal;
  const e = K.era;
  const tab = K.mt(thornArmor(p, e));
  const cap = K.mt(leafCap(p, e));
  const wood = K.m(p.bark, { tex: "bark" });
  const dark = K.m(p.bark2);
  const glow = K.m(p.glow, { glow: true });
  const big = K.pick(1, 1.25, 1.05);
  K.rig("body", V(0, 0, 0), () => {
    K.rig("pelvis", V(0, 0.3, 0), () => {
      for (const s of [-1, 1])
        K.rig(s < 0 ? "thL" : "thR", V(s * 0.07, 0.3, 0), () => {
          K.limb(V(s * 0.07, 0.3, 0), V(s * 0.07, 0.17, 0.015), 0.055, 0.045, wood);
          K.sph(0.05, wood, s * 0.07, 0.17, 0.015);
          K.rig(s < 0 ? "shL" : "shR", V(s * 0.07, 0.17, 0.015), () => {
            K.limb(V(s * 0.07, 0.17, 0.015), V(s * 0.07, 0.05, 0.0), 0.045, 0.036, wood);
            K.box(0.09, 0.045, 0.14, dark, s * 0.07, 0.022, 0.04);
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
          // thorny pauldrons
          for (const s of [-1, 1]) {
            K.sph(0.07, wood, s * 0.2, 0.5, 0, 1.2, 0.8, 1);
            K.cone(0.025, 0.1, K.m(p.thorn), s * 0.24, 0.56, 0, 0, 0, s * -0.5);
          }
          // the shield arm: a big leaf
          arm(K, -1, V(-0.2, 0.5, 0.02), V(-0.21, 0.42, 0.07), V(-0.2, 0.36, 0.12), wood, [0.04, 0.036, 0.03], false, () =>
            K.cyl(0.12, 0.12, 0.02, K.mt(leafShieldTex(p, e), { two: true }), -0.22, 0.38, 0.1, Math.PI / 2, 0, 0.4),
          );
          // the sword arm: a long thorn
          arm(K, 1, V(0.2, 0.5, 0.02), V(0.22, 0.42, 0.08), V(0.24, 0.36, 0.14), wood, [0.04, 0.036, 0.03], false, () => {
            const wr = V(0.24, 0.36, 0.14);
            const dir = wr
              .clone()
              .sub(V(0.22, 0.42, 0.08))
              .normalize();
            const tip = wr.clone().addScaledVector(dir, 0.45);
            K.limb(wr, tip, 0.024, 0.004, K.m(p.thorn));
            K.sph(0.02, glow, wr.x, wr.y, wr.z);
          });
          const hy = 0.64;
          K.rig("head", V(0, hy - 0.1, 0), () => {
            K.head(0.115 * big, "treant", 0, hy, 0.01, { noNose: true });
            K.sph(0.13 * big, cap, 0, hy + 0.04, -0.005, 1, 0.85, 1);
            K.cone(0.03, 0.14, K.m(p.thorn), 0, hy + 0.2 * big, 0, 0, 0, 0);
            K.rig("plume", V(0, hy + 0.1, -0.02), () => K.cone(0.035, 0.16, K.m(p.accent), 0, hy + 0.14 * big, -0.1, -1.3));
          });
        });
      });
    });
  });
};

const BUILD: Record<Role, Build> = { k: king, q: queen, b: bishop, n: knight, r: rook, p: pawn };
const SCALE: Record<Role, number> = { k: 0.95, q: 0.9, b: 0.88, n: 0.9, r: 0.88, p: 0.95 };

export function thorn3d(era: Era3d, role: Role, side: Side): Figure3d {
  return rigFigure(era, side, PAL.thorn[side], BUILD[role], THORN_CLIPS[role], SCALE[role]);
}

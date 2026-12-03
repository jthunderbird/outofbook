// The pilot: the Restless king, a vampire lord, drawn the way the real models are:
// few polygons for the silhouette, and the costume, face and trim painted into the
// textures. The same artwork is painted at each console's texture size (32px PS1,
// 64px N64, 256px PS2), so each era gets the same costume at its own resolution.
import { CanvasTexture, Color, type Texture } from "three";
import { Kit, V } from "@outofbook/legions/retro/kit3d";
import { PAINT_SIZE, filter, type Era3d } from "@outofbook/legions/retro/paint";
import type { Pal } from "@outofbook/legions/retro/palettes";

const shade = (hex: string, k: number) => "#" + new Color(hex).multiplyScalar(k).getHexString();
const GOLD = "#e8be4a";

/** Paints in a 128-unit design space, then reduces to the console's texture size. */
function design(era: Era3d, draw: (g: CanvasRenderingContext2D) => void): Texture {
  const S = PAINT_SIZE[era];
  const D = era === "ps2" ? 256 : 128;
  const big = document.createElement("canvas");
  big.width = big.height = D;
  const g = big.getContext("2d")!;
  g.scale(D / 128, D / 128);
  draw(g);
  const out = document.createElement("canvas");
  out.width = out.height = S;
  const o = out.getContext("2d")!;
  o.imageSmoothingEnabled = true;
  o.imageSmoothingQuality = "high";
  o.drawImage(big, 0, 0, S, S);
  return filter(new CanvasTexture(out), era);
}

const poly = (g: CanvasRenderingContext2D, pts: [number, number][]) => {
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
};

/** The cloak: dark folds outside, and at the open front the whole costume (shirt, waistcoat, sash, boots) painted inside red lining. The front fills the texture; the back is plain cloth. */
function cloakTexture(p: Pal, era: Era3d) {
  return design(era, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 128);
    gr.addColorStop(0, p.cape);
    gr.addColorStop(1, p.cape2);
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    for (let x = 2; x < 128; x += 11) {
      g.fillStyle = "rgba(255,255,255,0.07)";
      g.fillRect(x, 0, 4, 128);
      g.fillStyle = "rgba(0,0,0,0.22)";
      g.fillRect(x + 5, 0, 3, 128);
    }
    g.fillStyle = p.lining;
    g.fillRect(0, 118, 128, 10);
    g.strokeStyle = GOLD;
    g.lineWidth = 1.4;
    g.beginPath();
    for (let x = 0; x <= 128; x += 4) g.lineTo(x, 123 + (Math.round(x / 4) % 2 ? 2 : -2));
    g.stroke();
    // the open front: a wedge widening toward the hem
    const wl = (y: number) => 13 + (31 * y) / 128;
    const X = 64;
    g.save();
    poly(g, [
      [X - wl(0), 0],
      [X + wl(0), 0],
      [X + wl(128), 128],
      [X - wl(128), 128],
    ]);
    g.clip();
    g.fillStyle = "#1a1220";
    g.fillRect(0, 0, 128, 128);
    for (const s of [-1, 1]) {
      g.fillStyle = p.lining;
      poly(g, [
        [X + s * wl(0), 0],
        [X + s * (wl(0) - 7), 0],
        [X + s * (wl(128) - 7), 128],
        [X + s * wl(128), 128],
      ]);
      g.fill();
    }
    // shirt, cravat, medallion
    g.fillStyle = "#f2eef8";
    poly(g, [
      [X - 9, 4],
      [X + 9, 4],
      [X + 5, 36],
      [X - 5, 36],
    ]);
    g.fill();
    g.strokeStyle = "#a8a0b8";
    g.lineWidth = 1;
    for (let y = 9; y < 34; y += 5) {
      g.beginPath();
      g.moveTo(X - 7, y);
      g.lineTo(X, y + 3);
      g.lineTo(X + 7, y);
      g.stroke();
    }
    g.fillStyle = GOLD;
    g.beginPath();
    g.arc(X, 33, 5, 0, 7);
    g.fill();
    g.fillStyle = "#d02030";
    g.beginPath();
    g.arc(X, 33, 2.1, 0, 7);
    g.fill();
    // waistcoat: lapels, gold edging and buttons
    g.fillStyle = "#2a1e38";
    poly(g, [
      [X - 11, 38],
      [X + 11, 38],
      [X + 17, 98],
      [X - 17, 98],
    ]);
    g.fill();
    g.strokeStyle = shade(GOLD, 0.85);
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(X - 11, 38);
    g.lineTo(X, 62);
    g.lineTo(X + 11, 38);
    g.stroke();
    g.fillStyle = GOLD;
    for (const y of [52, 64, 76, 88]) {
      g.beginPath();
      g.arc(X, y, 2.6, 0, 7);
      g.fill();
    }
    // sash with a buckle, trousers, boots
    g.fillStyle = p.lining;
    g.fillRect(X - 19, 93, 38, 11);
    g.fillStyle = GOLD;
    g.fillRect(X - 5, 93.5, 10, 10);
    g.fillStyle = "#14101c";
    g.fillRect(X - 17, 104, 34, 14);
    g.fillStyle = "rgba(255,255,255,0.08)";
    g.fillRect(X - 1, 104, 2, 14);
    g.fillStyle = "#0c0812";
    g.fillRect(X - 24, 116, 48, 12);
    g.fillStyle = GOLD;
    g.fillRect(X - 17, 119, 9, 4);
    g.fillRect(X + 8, 119, 9, 4);
    g.restore();
    g.strokeStyle = GOLD;
    g.lineWidth = 1.4;
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(X + s * (wl(0) + 0.7), 0);
      g.lineTo(X + s * (wl(128) + 0.7), 128);
      g.stroke();
    }
  });
}

/** The face, painted across the front of the head: pale and gaunt, red eyes, a smirk and fangs. */
function faceTexture(p: Pal, era: Era3d) {
  return design(era, (g) => {
    const sk = p.skin;
    const gr = g.createLinearGradient(0, 0, 0, 128);
    gr.addColorStop(0, shade(sk, 0.95));
    gr.addColorStop(1, shade(sk, 0.78));
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    // hollow cheeks and eye sockets
    g.fillStyle = "rgba(70,40,90,0.28)";
    for (const s of [-1, 1]) {
      g.beginPath();
      g.ellipse(64 + s * 28, 88, 9, 17, s * 0.2, 0, 7);
      g.fill();
      g.fillStyle = "rgba(80,30,80,0.34)";
      g.beginPath();
      g.ellipse(64 + s * 17, 62, 13, 9, 0, 0, 7);
      g.fill();
      g.fillStyle = "rgba(70,40,90,0.28)";
    }
    // hair above and at the temples, with a widow's peak
    g.fillStyle = p.hair;
    poly(g, [
      [0, 0],
      [128, 0],
      [128, 52],
      [108, 48],
      [100, 30],
      [76, 30],
      [64, 44],
      [52, 30],
      [28, 30],
      [20, 48],
      [0, 52],
    ]);
    g.fill();
    g.fillStyle = shade(p.hair, 1.8);
    for (let x = 6; x < 124; x += 8) g.fillRect(x, 4, 1, 22);
    // brows, eyes
    for (const s of [-1, 1]) {
      const ex = 64 + s * 17;
      g.fillStyle = shade(p.hair, 0.9);
      poly(g, [
        [64 + s * 8, 55],
        [ex + s * 12, 46],
        [ex + s * 12, 51],
        [64 + s * 8, 59],
      ]);
      g.fill();
      g.fillStyle = "#f6efd8";
      g.beginPath();
      g.ellipse(ex, 63, 9.5, 4.8, 0, 0, 7);
      g.fill();
      g.fillStyle = p.eyes;
      g.beginPath();
      g.arc(ex, 63, 4.4, 0, 7);
      g.fill();
      g.fillStyle = shade(p.eyes, 0.5);
      g.beginPath();
      g.arc(ex, 63, 4.4, 0, 7);
      g.lineWidth = 0.9;
      g.strokeStyle = shade(p.eyes, 0.45);
      g.stroke();
      g.fillStyle = "#0a0610";
      g.beginPath();
      g.ellipse(ex, 63, 1.4, 3.4, 0, 0, 7);
      g.fill();
      g.fillStyle = "#fff";
      g.fillRect(ex - 3, 60, 1.6, 1.6);
      g.strokeStyle = "#1a1020";
      g.lineWidth = 1.5;
      g.beginPath();
      g.ellipse(ex, 63, 9.5, 4.8, 0, Math.PI, Math.PI * 2);
      g.stroke();
    }
    // nose
    g.fillStyle = "rgba(70,40,90,0.3)";
    poly(g, [
      [62, 62],
      [60, 78],
      [56, 81],
      [72, 81],
      [68, 78],
      [66, 62],
    ]);
    g.fill();
    g.fillStyle = "#2a1a30";
    g.fillRect(59, 80, 2.2, 1.6);
    g.fillRect(67, 80, 2.2, 1.6);
    // mouth: a thin dark red smirk and two fangs
    g.strokeStyle = shade(p.lining, 0.7);
    g.lineWidth = 2.4;
    g.beginPath();
    g.moveTo(51, 96);
    g.quadraticCurveTo(64, 98, 78, 93);
    g.stroke();
    g.fillStyle = shade(p.lining, 1.1);
    g.fillRect(56, 98, 16, 3);
    g.fillStyle = "#fff";
    for (const x of [57, 69]) {
      poly(g, [
        [x, 96.5],
        [x + 3, 96.5],
        [x + 1.5, 104],
      ]);
      g.fill();
    }
    g.fillStyle = "rgba(60,30,70,0.25)";
    g.fillRect(62, 107, 4, 6);
    // neck shadow
    g.fillStyle = "rgba(10,5,20,0.5)";
    g.fillRect(0, 116, 128, 12);
  });
}

/** The slicked-back hair: dark with strand highlights. */
function hairTexture(p: Pal, era: Era3d) {
  return design(era, (g) => {
    g.fillStyle = p.hair;
    g.fillRect(0, 0, 128, 128);
    g.strokeStyle = shade(p.hair, 2.4);
    g.lineWidth = 1.2;
    for (let x = 2; x < 128; x += 5) {
      g.beginPath();
      g.moveTo(x, 0);
      g.quadraticCurveTo(x + 3, 60, x - 2, 128);
      g.stroke();
    }
  });
}

/** One wing of the high collar: red lining on one face, black outside with gold edging on the other. */
function collarTexture(p: Pal, era: Era3d, inside: boolean) {
  return design(era, (g) => {
    g.fillStyle = inside ? p.lining : p.cape2;
    g.fillRect(0, 0, 128, 128);
    if (inside) {
      g.strokeStyle = shade(p.lining, 0.7);
      g.lineWidth = 2;
      for (let y = 0; y < 128; y += 16) {
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(128, y + 16);
        g.moveTo(0, y + 16);
        g.lineTo(128, y);
        g.stroke();
      }
    }
    g.strokeStyle = GOLD;
    g.lineWidth = 5;
    g.strokeRect(2, 2, 124, 124);
  });
}

export function vampire(K: Kit) {
  const p = K.pal;
  const era = K.era;
  const cloak = K.mt(cloakTexture(p, era), { sheen: p.lining });
  const lite = K.rich > 1;
  const sub = lite ? 2 : 0;
  // the cloak, one smooth shape from the high collar to the hem (the painted front is the costume)
  K.loft(
    [
      { y: 0, rx: 0.38, rz: 0.28, sq: 0.15 },
      { y: 0.2, rx: 0.3, rz: 0.23 },
      { y: 0.5, rx: 0.22, rz: 0.17 },
      { y: 0.72, rx: 0.26, rz: 0.15, sq: 0.4 },
      { y: 0.88, rx: 0.16, rz: 0.11 },
      { y: 0.97, rx: 0.08, rz: 0.07 },
    ],
    cloak,
    { sub, folds: [9, 0.05], uvZoom: 2.4, uvClamp: true },
  );
  // the collar's two tall wings
  const inner = K.mt(collarTexture(p, era, true), { two: true });
  const outer = K.mt(collarTexture(p, era, false), { two: true });
  for (const s of [-1, 1]) {
    const x = s * 0.13;
    K.plane(0.13, 0.2, inner, x, 1.02, -0.02, -0.12, s * 0.5, s * -0.28);
    K.plane(0.13, 0.2, outer, x - s * 0.006, 1.02, -0.035, -0.12, s * 0.5 + Math.PI, s * 0.28);
  }
  // head: a painted face, slicked hair, a nose and ears
  const hy = 1.12;
  const face = K.mt(faceTexture(p, era));
  K.head(0.125, "vamp", 0, hy, 0.01, { w: 0.92, chin: 0.6, mat: face, uvZoom: 2.2, uvClamp: true, noNose: true, noEars: true });
  const hair = K.mt(hairTexture(p, era));
  K.loft(
    [
      { y: 0.03, rx: 0.127, rz: 0.12, oz: -0.014 },
      { y: 0.075, rx: 0.129, rz: 0.125, oz: -0.014 },
      { y: 0.12, rx: 0.095, rz: 0.095, oz: -0.01 },
      { y: 0.145, rx: 0.002, rz: 0.002 },
    ],
    hair,
    { y: hy, z: 0.0, seg: K.pick(8, 10, 18) },
  );
  const skin = K.m(p.skin);
  K.cone(0.022, 0.06, skin, 0, hy - 0.025, 0.14, Math.PI / 2 + 0.1);
  for (const s of [-1, 1]) K.cone(0.026, 0.085, skin, s * 0.125, hy + 0.01, 0.0, 0, 0, s * -1.5);
  // hands: pale gloved hands at the cloak's edge, claws on the PS2
  const hand = K.m("#f2eef8");
  for (const s of [-1, 1]) {
    const w = V(s * 0.17, 0.58, 0.2);
    K.limb(V(s * 0.2, 0.72, 0.06), w, 0.045, 0.034, K.m(p.cape));
    if (K.era === "ps1") K.box(0.06, 0.08, 0.05, hand, w.x, w.y - 0.04, w.z);
    else if (K.era === "n64") K.sph(0.062, hand, w.x, w.y - 0.04, w.z, 1, 0.9, 1);
    else {
      K.sph(0.04, hand, w.x, w.y - 0.035, w.z, 1, 1.1, 0.8);
      for (let i = -1; i <= 2; i++) {
        const b = V(w.x + (i - 0.5) * 0.02, w.y - 0.07, w.z + 0.015);
        K.limb(b, V(b.x + s * 0.004, b.y - 0.07, b.z + 0.02), 0.01, 0.006, hand);
        K.cone(0.006, 0.025, K.m("#2a1a30"), b.x + s * 0.004, b.y - 0.085, b.z + 0.025, Math.PI * 0.95);
      }
    }
  }
  if (K.era === "ps2") {
    // a medallion and two bats in the air
    K.torus(0.026, 0.006, K.m(GOLD, { metal: true }), 0, 0.82, 0.215, 0);
    const bat = K.m("#17101f", { two: true });
    for (const [x, y, z, a] of [
      [-0.5, 1.2, 0.1, 0.5],
      [0.52, 1.02, 0.2, -0.5],
    ]) {
      K.sph(0.03, bat, x, y, z, 1, 0.8, 1.3);
      for (const s of [-1, 1])
        K.loft(
          [
            { y: 0, rx: 0.002, rz: 0.06 },
            { y: 0.1, rx: 0.003, rz: 0.04 },
            { y: 0.2, rx: 0.002, rz: 0.01 },
          ],
          bat,
          { x: x + s * 0.02, y, z, rz: s * (-1.2 + a * 0.4) },
        );
    }
    K.halo(p.eyes, 0.2, 0, hy, 0.12);
  }
}

// The Thornwood's 2D sprites, in profile and facing right (the dark side is the same
// sprite mirrored): a flat skeleton for each piece, bones and joints as in the 3D rigs,
// every frame that skeleton posed by the same clips and drawn on top. The Elder Oak,
// Dryad and Thornpriest are drawn on the Stormcourt's robed figure (a bell skirt from a
// bending waist, arms with elbows) with their own heads, crowns and held things; the
// Thornling, Stag and Treant have bodies of their own.
import type { Anim } from "../action";
import { Sprite, darken } from "../kit2d";
import type { Pal, Role } from "../palettes";
import { G, INK, U, dd, drawWith, du, fw, loc, mv, robed, type P, type PixelEra } from "../sprites";
import { THORN_MOVES } from "./clips";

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
    const col = far ? p.bark2 : p.bark;
    g.fill(g.L(hip, knee, 1.9), col, { round: 1 });
    g.fill(g.L(knee, ankle, 1.7), col, { round: 1 });
    g.fill(g.EP(knee, 2.1, 2.1, 0), col, { round: 1 });
    // a rooty foot
    g.fill(
      g.PL([
        [ankle[0] - 1.8, ankle[1] - 1.2],
        [ankle[0] + 4.4, ankle[1] + 0.4],
        [ankle[0] + 4, ankle[1] + 1.6],
        [ankle[0] - 1.8, ankle[1] + 1.6],
      ]),
      far ? darken(p.bark2, 0.8) : p.bark2,
      { round: 1 },
    );
  };
  const armOf = (side: "L" | "R", far: boolean) => {
    const a = ch + J("ua" + side);
    const elbow = mv(sh, dd(a), 4.4);
    const b = a + J("fa" + side);
    const wrist = mv(elbow, dd(b), 4.4);
    const col = far ? p.bark2 : p.bark;
    g.fill(g.L(sh, elbow, 1.8), col, { round: 1 });
    g.fill(g.L(elbow, wrist, 1.6), col, { round: 1 });
    g.fill(g.EP(wrist, 1.8, 1.8, 0), p.bark2, { round: 1 });
    return { wrist, b };
  };
  leg("L", true);
  // the shield arm, behind the body, with a big leaf held out
  const far = armOf("L", true);
  g.fill(g.EP([far.wrist[0] + 1.5, far.wrist[1] - 1], 2.6, 4.6, 0.1), p.leaf, { round: 1 });
  g.flat(g.L([far.wrist[0] + 1.5, far.wrist[1] - 4.4], [far.wrist[0] + 1.5, far.wrist[1] + 2.4], 0.5), p.leaf2);
  // the bark tunic with a leaf belt
  const n1 = fw(sp);
  g.fill(g.PL([mv(hip, n1, -4.6), mv(hip, n1, 4.6), mv(sh, fw(ch), 5.2), mv(sh, fw(ch), -5.2)]), p.bark, { round: 2 });
  g.fill(g.L(mv(hip, du(sp), 0.5), mv(sh, du(ch), -2.5), 1.1), p.leaf, { round: 1 });
  g.flat(g.PL([mv(mv(hip, du(sp), 2), n1, -4.7), mv(mv(hip, du(sp), 2), n1, 4.7), mv(mv(hip, du(sp), 3.1), n1, 4.7), mv(mv(hip, du(sp), 3.1), n1, -4.7)]), p.leaf2);
  leg("R", false);
  // the face of bark, a pointed leaf cap with a thorn and a curl at the back
  const H = loc(head, hd);
  g.fill(g.PL([H(-4, 0), H(-10, -1), H(-8, 5), H(-3, 5)]), p.leaf2, { round: 1 });
  g.fill(g.EP(head, 5, 5, hd), p.bark, { round: 2 });
  g.flat(g.PL([H(0.8, 1.4), H(5.6, 1.4), H(5.6, -0.4), H(0.8, -0.4)]), INK);
  g.dot(H(3.6, 0.5), p.glow);
  g.fill(g.PL([H(-5.6, 1.6), H(5.8, 1.6), H(4, 6), H(0, 9), H(-4, 6)]), p.leaf, { round: 2 });
  g.fill(g.PL([H(-1.4, 7.6), H(0.4, 12), H(2.2, 7.6)]), p.thorn, { round: 1, dither: false });
  // thorns on the shoulder
  g.fill(g.PL([mv(sh, fw(ch), -1.5), mv(mv(sh, fw(ch), -1.5), du(ch), 4.6), mv(sh, fw(ch), 1.6)]), p.thorn, { round: 1, dither: false });
  // the sword arm, last, with a long thorn carrying on along the forearm
  const near = armOf("R", false);
  const tip = mv(near.wrist, dd(near.b), 11);
  g.flat(g.L(near.wrist, tip, 1.1), p.thorn);
  g.flat(g.L(near.wrist, tip, 0.35), "#ffffff");
  g.dot(near.wrist, p.glow);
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
  const col = p.coat;
  const col2 = p.coat2;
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
      p.bark2,
    );
  };
  const neck1 = cp + J("neck1");
  const neckA = chestP;
  const neckM = mv(neckA, du(neck1 + 0.4), 6);
  const n2 = neck1 + J("neck2");
  const neckT = mv(neckM, du(n2 + 0.3), 6);
  const hdA = n2 + J("head");
  const headC = mv(neckT, du(hdA + 1.75), 3.6);
  // the short pale tail
  const tA = pitch + J("tail1");
  const tail1 = mv([pel[0] - 1.5, pel[1] - 1], dd(tA + 0.5), 3.5);
  g.fill(g.L([pel[0] - 1.5, pel[1] - 1], tail1, 2.4), p.antler, { round: 1 });
  leg("hl", [pel[0] + 0.5, pel[1] + 2], -pitch * 0.9, 5.5, 6, true, 0);
  leg("fl", mv(chestP, du(cp), -2.5), cp, 5.5, 6, true, 0.15);
  // a mane of leaves along the neck
  g.fill(g.PL([mv(neckA, du(neck1), -1), mv(neckM, du(neck1 + 0.4), -2), mv(neckT, du(n2), -1.5), mv(neckT, du(n2 + 0.4), -4), mv(neckM, du(neck1), -4.5), mv(neckA, fw(sp), -3)]), p.leaf, {
    round: 1,
  });
  // barrel, and a saddle of moss with blossoms
  const mid = mv(pel, fw(sp), 6.2);
  g.fill(g.EP(mid, 9.4, 5.2, sp), col, { round: 2 });
  g.fill(g.PL([mv(mv(pel, fw(sp), 3), du(sp), 5), mv(mv(pel, fw(sp), 11), du(sp), 5), mv(mv(pel, fw(sp), 11), du(sp), 2), mv(mv(pel, fw(sp), 3), du(sp), 2)]), p.leaf2, { round: 1 });
  for (const d of [4, 7, 10]) g.dot(mv(mv(pel, fw(sp), d), du(sp), 4.6), p.petal);
  // neck, head with a pale muzzle, ears
  g.fill(g.PL([mv(neckA, fw(sp), -3.5), mv(neckA, fw(sp), 3), mv(neckM, fw(cp), 3), mv(neckT, fw(n2), 2.6), mv(neckT, fw(n2), -2.2), mv(neckM, fw(neck1), -3.2)]), col, { round: 2 });
  const Hh = loc(headC, hdA + 1.75 - Math.PI / 2);
  g.fill(g.PL([Hh(-4.5, -2.2), Hh(3.8, -2.6), Hh(5.2, 0), Hh(3.8, 2.4), Hh(-4.4, 2.6)].map(([x, y]) => [x, y] as P)), col, { round: 1 });
  g.fill(g.PL([Hh(2, -2.4), Hh(5.2, 0), Hh(3.8, 2.4), Hh(2, 2.4)]), p.antler, { round: 1, dither: false });
  g.fill(g.PL([Hh(-3, 2.2), Hh(-3.4, 5.2), Hh(-0.4, 2.6)]), col, { round: 1, dither: false });
  g.dot(Hh(-0.5, 0.8), INK);
  g.dot(Hh(4.9, -0.6), INK);
  // the antlers: a main beam swept back, tines forward, tipped with glow
  const A = loc(headC, hdA + 1.75 - Math.PI / 2);
  g.flat(g.L(A(-1, 2.4), A(-3, 5.4), 0.9), p.antler);
  g.flat(g.L(A(-3, 5.4), A(-6.6, 7), 0.8), p.antler);
  g.flat(g.L(A(-2, 4), A(1.2, 6.4), 0.7), p.antler);
  g.flat(g.L(A(-4, 6), A(-3, 9.4), 0.7), p.antler);
  g.dot(A(-3, 9.6), p.glow);
  g.dot(A(1.4, 6.6), p.glow);
  // a pale ruff of fur at the chest
  g.fill(g.EP(mv(chestP, fw(cp), 1.8), 3.2, 4.4, cp), p.antler, { round: 1 });
  leg("hr", [pel[0] + 1.5, pel[1] + 2.5], -pitch * 0.9, 5.5, 6, false, 0);
  leg("fr", mv(chestP, du(cp), -2), cp, 5.5, 6, false, 0.15);
}

// ----------------------------------------------------------------- king
function king(g: G) {
  const { p } = g;
  const orb = g.pose["orb:s"]?.[0] ?? 1;
  robed(g, {
    robe: p.bark,
    trim: p.leaf2,
    hemW: 10,
    skirtLen: 9.6,
    sleeve: p.bark,
    behind: (g, hip) => {
      // roots splaying from under the hem
      for (const dx of [-11, -7, 8, 12]) g.flat(g.L([hip[0] + dx * 0.6, 27], [hip[0] + dx, 29.4], 0.8), p.bark2);
    },
    collar: (g, sh, ch) => {
      g.fill(g.EP(sh, 8.6, 3.9, ch + Math.PI / 2 - 1.5707), p.leaf2, { round: 2 });
      g.fill(g.EP(mv(sh, fw(ch), -5), 3.8, 3.2, 0), p.leaf, { round: 1 });
    },
    head: (g, c, hd) => {
      const H = loc(c, hd);
      g.fill(g.EP(c, 4.7, 5.1, hd), p.bark, { round: 2 });
      g.flat(g.PL([H(1, 1.2), H(5, 1.2), H(5, -0.2), H(1, -0.2)]), INK);
      g.dot(H(3.4, 0.5), p.glow);
      // a long beard of moss
      g.fill(g.PL([H(-3, -2), H(4, -2), H(5, -7), H(1, -10), H(-3, -6)]), p.leaf2, { round: 1 });
      // the crown of antlers and leaves
      g.fill(g.PL([H(-5, 4.4), H(4.6, 4.4), H(4.6, 2.6), H(-5, 2.6)]), p.bark2, { round: 1 });
      g.flat(g.L(H(-3, 4.6), H(-5, 10), 0.8), p.antler);
      g.flat(g.L(H(-5, 10), H(-8, 13), 0.7), p.antler);
      g.flat(g.L(H(-4.2, 8), H(-1, 11), 0.7), p.antler);
      g.flat(g.L(H(2.4, 4.6), H(4, 11), 0.8), p.antler);
      g.flat(g.L(H(4, 11), H(7, 13), 0.7), p.antler);
      g.flat(g.L(H(3.2, 8), H(6.4, 8.6), 0.7), p.antler);
      g.dot(H(-8, 13), p.glow);
      g.dot(H(7, 13), p.glow);
      g.fill(g.PL([H(-1.4, 5), H(0, 9), H(1.6, 5)]), p.leaf, { round: 1, dither: false });
    },
    held: (g, side, wrist, th) => {
      if (side !== "R") return;
      // the staff stays upright in the fist, a glowing seed in its crook
      const s = th + (g.pose.staff?.[0] ?? 0);
      const base = mv(wrist, du(s), -9);
      const top = mv(wrist, du(s), 13);
      g.fill(g.L(base, top, 1), p.bark2, { round: 1 });
      const Hs = loc(top, s);
      g.flat(g.L(Hs(0, 0), Hs(3, 3), 0.7), p.bark2);
      g.flat(g.L(Hs(0, 0), Hs(-3, 3), 0.7), p.bark2);
      const r = 2.4 * orb;
      g.fill(g.EP(mv(top, du(s), 2), r, r, 0), p.glow, { round: 1 });
      g.spark(mv(top, du(s), 2));
      if (orb > 1.4) for (let i = 0; i < 4; i++) g.spark([top[0] + Math.cos(i * 1.6 + orb * 3) * (r + 2.5), top[1] - 2 + Math.sin(i * 1.6 + orb * 3) * (r + 2.5)], i % 2 ? "#ffffff" : p.glow);
    },
  });
}

// ---------------------------------------------------------------- queen
function queen(g: G) {
  const { p } = g;
  const fireL = g.pose["fireL:s"]?.[0] ?? 0;
  const fireR = g.pose["fireR:s"]?.[0] ?? 0;
  robed(g, {
    robe: p.leaf2,
    trim: p.petal,
    hemW: 10.5,
    skirtLen: 9.6,
    sleeve: p.leaf2,
    behind: (g, hip, _sh, _ch, hd, head) => {
      const hair = g.J("hair");
      const Hn = loc(head, hd);
      // the fan of petals behind her head, the long hair swaying, a train of leaves
      g.fill(g.PL([Hn(-3, -7), Hn(-9, 8), Hn(-6, 4), Hn(-4, 11), Hn(-1, 5), Hn(1, -3)]), p.petal, { round: 1 });
      g.fill(g.PL([Hn(-3, 3), Hn(-7, -3 - hair * 4), Hn(-9 - hair * 6, -11), Hn(-6, -12), Hn(-2, -2)]), p.leaf2, { round: 2 });
      g.fill(
        g.PL([
          [hip[0] - 3, hip[1] + 4],
          [hip[0] - 13, 29.5],
          [hip[0] - 4, 29.5],
        ]),
        p.leaf,
        { round: 1 },
      );
    },
    head: (g, c, hd) => {
      const H = loc(c, hd);
      g.fill(g.EP(c, 4.3, 4.8, hd), p.skin, { round: 2 });
      g.fill(g.EP(H(4, -0.6), 1.2, 1.1, 0), p.skin, { round: 1 });
      g.dot(H(2, 0.5), INK);
      g.dot(H(3.2, -2.6), p.accent);
      // a flower crown: a ring of leaves with three blooms
      g.fill(g.PL([H(-5, 4.4), H(4.4, 4.4), H(4.4, 2.8), H(-5, 2.8)]), p.leaf, { round: 1 });
      for (const dx of [-3.6, 0, 3.4]) {
        g.fill(g.EP(H(dx, 5.6), 1.9, 2, hd), p.petal, { round: 1 });
        g.dot(H(dx, 5.6), p.glow);
      }
      g.flat(g.L(H(-4.4, 4.6), H(-6, 9), 0.7), p.leaf);
      g.flat(g.L(H(4, 4.6), H(5.6, 9), 0.7), p.leaf);
    },
    held: (g, side, wrist, th) => {
      const f = side === "L" ? fireL : fireR;
      if (f < 0.2) return;
      const c = mv(wrist, fw(th), 3.2);
      const r = 1.4 + 3.2 * f;
      g.fill(g.EP(c, r, r, 0), p.leaf, { round: 1 });
      g.fill(g.EP(c, r * 0.55, r * 0.55, 0), p.glow, { round: 1 });
      if (f > 0.8) g.spark([c[0] + r * 0.9, c[1] - r], p.petal);
    },
  });
}

// --------------------------------------------------------------- bishop
function bishop(g: G) {
  const { p } = g;
  const bolt = g.pose["bolt:s"]?.[0] ?? 1;
  robed(g, {
    robe: p.leaf2,
    trim: p.bark,
    hemW: 9,
    skirtLen: 9.6,
    sleeve: p.leaf2,
    behind: (g, hip) => {
      for (const dx of [-10, -6, 7, 11]) g.flat(g.L([hip[0] + dx * 0.6, 27.5], [hip[0] + dx, 29.4], 0.8), p.bark);
    },
    collar: (g, sh, ch) => g.fill(g.EP(sh, 7.6, 3.2, ch), p.bark, { round: 1 }),
    head: (g, c, hd) => {
      const H = loc(c, hd);
      // a mossy hood, and over it the tall mitre of twigs and thorns, bent back at the tip
      g.fill(g.PL([H(-6, -3), H(-1, 2), H(2, 6), H(-5, 7), H(-2, 3), H(5, -3)]), p.leaf2, { round: 3, light: [-0.8, -0.5] });
      g.fill(g.PL([H(-3.6, 4.4), H(3.4, 4.4), H(2, 8.4), H(-0.6, 11.4), H(-3, 9)]), p.bark2, { round: 2 });
      g.flat(g.L(H(-0.6, 11.4), H(-3, 12.6), 0.7), p.bark2);
      g.flat(g.L(H(-3, 7), H(-5.4, 8.4), 0.6), p.thorn);
      g.flat(g.L(H(2, 7), H(4.4, 8.2), 0.6), p.thorn);
      g.fill(g.EP(H(2, 0.5), 3.4, 4.2, hd), INK, { round: 0, dither: false });
      g.fill(g.EP(H(3, 1.4), 1.3, 0.9, 0), p.glow, { round: 0, dither: false });
      // the long pointed ear
      g.fill(g.PL([H(-5, -2), H(-11, 3), H(-5, 1)]), p.leaf2, { round: 1, dither: false });
      g.flat(g.L(H(-5, 4.4), H(5, 4.4), 0.7), p.glow);
    },
    held: (g, side, wrist, th) => {
      if (side !== "L") return;
      const s = th + (g.pose.staff?.[0] ?? 0);
      const base = mv(wrist, du(s), -9);
      const top = mv(wrist, du(s), 14);
      g.fill(g.L(base, top, 1), p.bark, { round: 1 });
      const Hb = loc(top, s);
      g.flat(g.L(Hb(0, -3), Hb(-3, 0), 0.7), p.bark);
      const z = 1 + (bolt - 1) * 0.5;
      g.fill(g.PL([Hb(-1.6 * z, 0), Hb(0, 6 * z), Hb(1.6 * z, 0)]), p.glow, { round: 1, dither: false });
      if (bolt > 1.5) for (let i = 0; i < 3; i++) g.spark([top[0] + (i - 1) * 4, top[1] - 3 - i * 3], i % 2 ? "#ffffff" : p.glow);
    },
  });
}

// ----------------------------------------------------------------- rook
function rook(g: G) {
  const { p } = g;
  const J = g.J;
  const root = g.pose.root ?? [0, 0, 0];
  const hip: P = [16 + root[2] * U, 19.4 - root[1] * U];
  const sp = J("spine");
  const ch = sp + J("chest");
  const chestBase = mv(hip, du(sp), 4);
  const sh = mv(chestBase, du(ch), 3.4);
  const hd = ch + J("head");
  const head = mv(sh, du(hd), 4.2);
  const leg = (side: "L" | "R", far: boolean) => {
    const a = J("th" + side);
    const knee = mv(hip, dd(a), 4.6);
    const b = a + J("sh" + side);
    const ankle = mv(knee, dd(b), 4.8);
    const col = far ? p.bark2 : p.bark;
    g.fill(g.L(hip, knee, 3.1), col, { round: 1 });
    g.fill(g.L(knee, ankle, 2.7), col, { round: 1 });
    g.fill(
      g.PL([
        [ankle[0] - 2.4, ankle[1] - 1.4],
        [ankle[0] + 5, ankle[1] + 0.4],
        [ankle[0] + 4.6, ankle[1] + 1.8],
        [ankle[0] - 2.4, ankle[1] + 1.8],
      ]),
      p.bark2,
      { round: 1 },
    );
  };
  const armOf = (side: "L" | "R", far: boolean) => {
    const a = ch + J("ua" + side);
    const elbow = mv(sh, dd(a), 5);
    const b = a + J("fa" + side);
    const wrist = mv(elbow, dd(b), 5);
    const col = far ? p.bark2 : p.bark;
    g.fill(g.L(sh, elbow, 2.7), col, { round: 1 });
    g.fill(g.L(elbow, wrist, 2.5), col, { round: 1 });
    g.fill(g.EP(elbow, 2.6, 2.6, 0), col, { round: 1 });
    g.fill(g.EP(wrist, 2.6, 2.6, 0), p.bark2, { round: 1 });
  };
  leg("L", true);
  armOf("L", true);
  // the trunk: broad, rounded like a tower, with a moss band at the top, rings of bark, a lit doorway
  const n1 = fw(sp);
  g.fill(g.PL([mv(hip, n1, -6.4), mv(hip, n1, 6.4), mv(sh, fw(ch), 7), mv(sh, fw(ch), -7)]), p.bark, { round: 3, light: [-0.9, -0.2] });
  for (const f of [0.35, 0.65]) {
    const a = mv(mv(hip, du(sp), 4 * f * 2), n1, -6);
    g.flat(g.L(a, mv(a, n1, 12), 0.45), p.bark2);
  }
  const door = mv(mv(hip, du(sp), 1), n1, 2.4);
  g.flat(g.PL([mv(door, du(sp), 0), mv(mv(door, du(sp), 0), n1, 3.4), mv(mv(door, du(sp), 5), n1, 3.4), mv(mv(door, du(sp), 6), n1, 1.7), mv(mv(door, du(sp), 5), n1, 0)]), INK);
  g.flat(g.L(mv(door, n1, 1.7), mv(mv(door, du(sp), 4.4), n1, 1.7), 0.5), p.glow);
  g.fill(g.L(mv(sh, fw(ch), -6.6), mv(sh, fw(ch), 6.6), 1.5), p.leaf2, { round: 1 });
  leg("R", false);
  // the face of bark under a battlement of leafy branches
  const H = loc(head, hd);
  g.fill(g.EP(head, 5.8, 5.2, hd), p.bark, { round: 2 });
  g.flat(g.PL([H(1, 1.6), H(5.6, 1.6), H(5.6, 0), H(1, 0)]), INK);
  g.dot(H(3.6, 0.8), p.glow);
  g.fill(g.PL([H(-6.5, 3.4), H(6.5, 3.4), H(6.5, 5.4), H(-6.5, 5.4)]), p.leaf2, { round: 1 });
  for (const dx of [-5.2, -1.4, 2.4, 5.8]) {
    g.flat(g.L(H(dx, 5.4), H(dx, 8.4), 1.5), p.bark2);
    g.fill(g.EP(H(dx, 9.4), 2.3, 2, 0), p.leaf, { round: 1 });
  }
  g.spark(H(0, 11.5), p.glow);
  armOf("R", false);
}

const PIECES: Record<Role, (g: G) => void> = { k: king, q: queen, b: bishop, n: knight, r: rook, p: pawn };

/** One frame of one Thornwood piece, drawn onto a new sprite. */
export const drawThorn = (era: PixelEra, role: Role, pal: Pal, anim: Anim, f: number, s: Sprite) => drawWith(PIECES, THORN_MOVES, era, role, pal, anim, f, s);

// The tribes that have console-era skins.
import { action, frame, solo } from "./action";
import type { RetroKit } from "./kit";
import { PAL } from "./palettes";
import { STORM_MOVES, drawSprite } from "./sprites";
import { storm3d } from "./storm3d";
import { thornAction, thornFrame, thornSolo } from "./thorn/action";
import { THORN_MOVES } from "./thorn/clips";
import { drawThorn } from "./thorn/sprites";
import { thorn3d } from "./thorn/thorn3d";

export const STORM_KIT: RetroKit = {
  id: "storm",
  tribeId: "stormcourt",
  name: "The Stormcourt",
  pal: PAL.storm,
  moves: STORM_MOVES,
  figure3d: storm3d,
  sprite: drawSprite,
  action,
  frame,
  solo,
  cues: {
    k: {
      move: [[0.25, "whoosh"]],
      take: [
        [0.85, "charge"],
        [1.0, "hum"],
        [2.0, "whoosh"],
      ],
    },
    q: {
      move: [[0.2, "whoosh"]],
      take: [
        [0.25, "fire"],
        [0.9, "death1"],
        [1.9, "whoosh"],
      ],
    },
    b: {
      move: [
        [0.1, "charge"],
        [0.34, "thunder"],
        [0.5, "zap"],
      ],
      take: [
        [0.0, "charge"],
        [0.55, "thunder"],
        [0.62, "death2"],
        [1.25, "zap"],
        [1.5, "zap"],
      ],
    },
    n: {
      move: [
        [0.2, "gallop"],
        [0.9, "land"],
        [1.6, "land"],
      ],
      take: [
        [0.2, "gallop"],
        [0.9, "land"],
        [1.55, "neigh"],
        [1.95, "slash"],
        [2.1, "death1"],
      ],
    },
    r: {
      move: [
        [0.1, "grind"],
        [0.5, "rubble"],
        [1.1, "stone1"],
        [1.7, "slam"],
      ],
      take: [
        [0.15, "portal"],
        [0.9, "portal"],
        [1.95, "slam"],
        [1.95, "death2"],
      ],
    },
    p: {
      move: [
        [0.2, "step1"],
        [0.5, "step2"],
        [0.8, "step3"],
      ],
      take: [
        [0.2, "step1"],
        [0.9, "swing"],
        [1.25, "slash"],
        [1.3, "death1"],
      ],
    },
  },
  shakes: { r: 1.95, b: 0.6, n: 2.1 },
};

export const THORN_KIT: RetroKit = {
  id: "thorn",
  tribeId: "thornwood",
  name: "The Thornwood",
  pal: PAL.thorn,
  moves: THORN_MOVES,
  figure3d: thorn3d,
  sprite: drawThorn,
  action: thornAction,
  frame: thornFrame,
  solo: thornSolo,
  cues: {
    k: {
      move: [
        [0.3, "step1"],
        [0.8, "step2"],
      ],
      take: [
        [0.3, "step1"],
        [0.9, "order"],
        [1.3, "slam"],
        [1.45, "rubble"],
        [2.0, "wood2"],
      ],
    },
    q: {
      move: [
        [0.2, "grind"],
        [0.8, "step1"],
      ],
      take: [
        [0.2, "grind"],
        [0.9, "order"],
        [1.05, "grind"],
        [1.45, "wood1"],
        [1.6, "death1"],
      ],
    },
    b: {
      move: [
        [0.1, "order"],
        [0.5, "grind"],
        [1.0, "rubble"],
        [1.5, "grind"],
      ],
      take: [
        [0.1, "order"],
        [0.5, "grind"],
        [1.0, "rubble"],
        [1.5, "slash"],
        [1.9, "grind"],
      ],
    },
    n: {
      move: [
        [0.2, "gallop"],
        [0.9, "land"],
        [1.6, "land"],
      ],
      take: [
        [0.2, "gallop"],
        [0.9, "land"],
        [1.55, "neigh"],
        [2.1, "whoosh"],
        [2.4, "wood2"],
      ],
    },
    r: {
      move: [
        [0.3, "land", 0.4],
        [0.8, "land", 0.4],
        [1.3, "land", 0.4],
      ],
      take: [
        [0.3, "land", 0.4],
        [0.8, "land", 0.4],
        [1.5, "wood1"],
        [1.97, "slam"],
        [1.97, "wood2"],
      ],
    },
    p: {
      move: [
        [0.2, "step1"],
        [0.5, "step2"],
        [0.8, "step3"],
      ],
      take: [
        [0.2, "step1"],
        [0.9, "swing"],
        [1.25, "slash"],
        [1.5, "grind"],
        [1.9, "death1"],
      ],
    },
  },
  shakes: { r: 1.97, k: 1.3 },
};

export const KITS: Record<string, RetroKit> = { [STORM_KIT.tribeId]: STORM_KIT, [THORN_KIT.tribeId]: THORN_KIT };

// The console-era skins: the tribes that have them (the Stormcourt and the Thornwood so far) drawn as an 8, 16, 32, 64 or 128-bit game
// would (packages/legions/src/retro). Each is an item the player owns ("mode:16bit"),
// and one at a time can be on (the profile's era). They replace the old skins: Noir
// and Sketch are gone, and Retro stays only until every tribe has its eras.
import type { RetroEra } from "@outofbook/legions/retro/tribeRetro";
import type { ItemId } from "./profile";

export interface EraInfo {
  era: RetroEra;
  item: ItemId;
  name: string;
  about: string;
  /** How it is won, for the Collection: "Buy in the Store" is a product in economy.ts. */
  how: string;
}

export const ERAS: EraInfo[] = [
  { era: 8, item: "mode:8bit", name: "8-bit", about: "Your tribes as an 8-bit game drew them: tiny flat-colored pixel sprites, stepped animation and flickering effects.", how: "Reach level 6" },
  {
    era: 16,
    item: "mode:16bit",
    name: "16-bit",
    about: "Your tribes as a 16-bit RPG drew them: shaded sprites that walk, strike, reel and fall, with swirling, glowing effects.",
    how: "Finish the puzzle trek",
  },
  {
    era: 32,
    item: "mode:32bit",
    name: "32-bit",
    about: "Your tribes as the first 3D consoles drew them: a few flat-shaded polygons, tiny painted textures and a wobble to every vertex.",
    how: "Buy in the Store",
  },
  { era: 64, item: "mode:64bit", name: "64-bit", about: "Your tribes as a bright 3D platformer drew them: round, soft-textured figures and glowing, bouncy magic.", how: "Buy in the Store" },
  { era: 128, item: "mode:128bit", name: "128-bit", about: "Your tribes as a late-console epic drew them: detailed painted figures, point lights and bloom on every spell.", how: "Buy in the Store" },
];

export const eraByItem = (id: string) => ERAS.find((e) => e.item === id);
export const eraOf = (era: string) => ERAS.find((e) => String(e.era) === era);

/** What an unlocked item is called in a reward. */
export const unlockName = (id: string) => (id === "mode:retro" ? "Retro mode" : eraByItem(id) ? `${eraByItem(id)!.name} era` : id);

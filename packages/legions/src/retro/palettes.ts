export type Side = "w" | "b";
export type Role = "k" | "q" | "b" | "n" | "r" | "p";
export type TribeId = "storm" | "thorn" | "wake";
export type Pal = Record<string, string>;

export const TRIBE_LIST: { id: TribeId; name: string }[] = [
  { id: "storm", name: "Stormcourt" },
  { id: "thorn", name: "Thornwood" },
  { id: "wake", name: "The Restless" },
];
export const ROLES: Role[] = ["k", "q", "b", "n", "r", "p"];

/** Colors by tribe and side; each tribe's figures read the names that suit them. */
export const PAL: Record<TribeId, Record<Side, Pal>> = {
  storm: {
    w: {
      robe: "#ece8de",
      robe2: "#b9b1a0",
      trim: "#fbfaf6",
      gold: "#d6ae4c",
      glow: "#8fe8ff",
      accent: "#d6ae4c",
      skin: "#ecd6c0",
      beard: "#f4f1ea",
      stone: "#d8d4ca",
      stone2: "#9a968c",
      horse: "#efeee8",
      horse2: "#b8b6ae",
      armor: "#e4e0d4",
      armor2: "#a29e90",
      floor: "#8d98b8",
      floor2: "#7783a6",
    },
    b: {
      robe: "#43307e",
      robe2: "#1e1438",
      trim: "#8296d0",
      gold: "#d6ae4c",
      glow: "#b080ff",
      accent: "#e0662a",
      skin: "#a99cb4",
      beard: "#cfc6d6",
      stone: "#4c4864",
      stone2: "#262338",
      horse: "#35324a",
      horse2: "#17151f",
      armor: "#3c3a54",
      armor2: "#1a1826",
      floor: "#4a4a62",
      floor2: "#3a3a52",
    },
  },
  thorn: {
    w: { bark: "#a07a4c", bark2: "#6f5233", leaf: "#8fcf5a", leaf2: "#5a9a3a", glow: "#ffe98a", antler: "#efe3c0", coat: "#c9985a", coat2: "#8a6a3c", floor: "#6f8f4a", floor2: "#5d7d3c" },
    b: { bark: "#4b3326", bark2: "#2c1d16", leaf: "#4a8a4a", leaf2: "#2a5a30", glow: "#ff5a8a", antler: "#b8a98a", coat: "#5a3e2c", coat2: "#33241a", floor: "#3c5a34", floor2: "#2f4a2a" },
  },
  wake: {
    w: {
      cape: "#6f5fa6",
      cape2: "#4a3d7a",
      lining: "#b0344f",
      skin: "#c9bfd8",
      hair: "#2a2238",
      fur: "#d2ccdc",
      fur2: "#9a92ac",
      eyes: "#ffd23a",
      stone: "#d2d3d6",
      stone2: "#8f9096",
      dirt: "#6a4c34",
      hand: "#9ac28a",
      floor: "#6a5a92",
      floor2: "#594a82",
    },
    b: {
      cape: "#1d1428",
      cape2: "#0c0812",
      lining: "#8a1020",
      skin: "#9d92ad",
      hair: "#0c0812",
      fur: "#433c52",
      fur2: "#26202f",
      eyes: "#ff4a2a",
      stone: "#50535c",
      stone2: "#2c2e36",
      dirt: "#3a2a20",
      hand: "#6f9a62",
      floor: "#3a2f52",
      floor2: "#2c2342",
    },
  },
};

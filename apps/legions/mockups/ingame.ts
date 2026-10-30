// Test page: the real game scene with a console era on the Stormcourt. ?era=8|16|32|64|128 (none: the game's own).
import { LegionsScene } from "@outofbook/legions/scene";
import { tribe } from "@outofbook/legions/tribes";
import type { RetroEra } from "@outofbook/legions/retro/tribeRetro";

const q = new URLSearchParams(location.search);
const era = q.get("era");
const scene = new LegionsScene(document.getElementById("host")!);
const t = tribe(q.get("tribe") ?? "stormcourt");
scene.setTribes({ w: t, b: t });
scene.setEra(era ? (+era as RetroEra) : null);
scene.setGlow(q.get("glow") !== "0");
scene.setPosition(q.get("fen") ?? "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1");
(window as unknown as { game: unknown }).game = {
  scene,
  setEra: (e: RetroEra | null) => scene.setEra(e),
  set: (fen: string, uci?: string) => scene.setPosition(fen, uci),
};

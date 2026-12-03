// Every frame of every animation of every piece, in the 8-bit and 16-bit eras, both sides:
// the sprite sheets (?tribe=stormcourt or ?tribe=thornwood).
import { spriteFrame } from "@outofbook/legions/retro/cards";
import { KITS, STORM_KIT } from "@outofbook/legions/retro/kits";
import { ROLES, type Role, type Side } from "@outofbook/legions/retro/palettes";
import { FRAMES, type PixelEra } from "@outofbook/legions/retro/sprites";
import type { Anim } from "@outofbook/legions/retro/action";

const q = new URLSearchParams(location.search);
const KIT = KITS[q.get("tribe") ?? ""] ?? STORM_KIT;
document.getElementById("title")!.textContent = `${KIT.name}: sprite sheets`;
document.getElementById("nav")!.innerHTML = Object.values(KITS)
  .map((k) => `<a href="?tribe=${k.tribeId}">${k.name}</a>`)
  .join("");
const NAMES: Record<Role, string> = { k: "King", q: "Queen", b: "Bishop", n: "Knight", r: "Rook", p: "Pawn" };
const ALL: Anim[] = ["idle", "walk", "attack", "cast", "hit", "die", "win"];

/** One piece's sheet: a row for each animation it has, a column for each frame. */
export function sheet(era: PixelEra, role: Role, side: Side) {
  const rows = ALL.filter(
    (a) =>
      KIT.moves.anims[role].includes(a) &&
      (a !== "attack" || !KIT.moves.anims[role].includes("cast") || role === "n" || role === "p" || role === "r") &&
      (a !== "cast" || role === "k" || role === "q" || role === "b"),
  );
  const size = era === 8 ? 16 : 32;
  const cols = Math.max(...rows.map((a) => FRAMES[era][a]));
  const c = document.createElement("canvas");
  c.width = size * cols;
  c.height = size * rows.length;
  const g = c.getContext("2d")!;
  rows.forEach((a, r) => {
    for (let f = 0; f < FRAMES[era][a]; f++) g.drawImage(spriteFrame(KIT, era, role, side, a, f), f * size, r * size);
  });
  return { canvas: c, rows };
}

const host = document.getElementById("sheets")!;
for (const era of [16, 8] as const) {
  const h = document.createElement("h2");
  h.textContent = `${era}-bit`;
  host.appendChild(h);
  for (const role of ROLES)
    for (const side of ["w", "b"] as Side[]) {
      const { canvas, rows } = sheet(era, role, side);
      const box = document.createElement("div");
      box.className = "piece";
      const t = document.createElement("b");
      t.textContent = `${NAMES[role]} (${side === "w" ? "light" : "dark"})`;
      const row = document.createElement("div");
      row.className = "row";
      const labels = document.createElement("div");
      const k = era === 8 ? 4 : 3;
      canvas.style.width = `${canvas.width * k}px`;
      canvas.style.height = `${canvas.height * k}px`;
      labels.innerHTML = rows.map((a) => `<div style="height:${(era === 8 ? 16 : 32) * k}px;display:flex;align-items:center;font-size:11px;color:#9a90bb;width:50px">${a}</div>`).join("");
      row.append(labels, canvas);
      box.append(t, row);
      host.appendChild(box);
    }
}
(window as unknown as { sheets: unknown }).sheets = {
  png: (era: PixelEra, role: Role, side: Side) => sheet(era, role, side).canvas.toDataURL("image/png"),
};

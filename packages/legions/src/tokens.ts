// Tokens for the game's modes (skins), each drawn in code in its own style:
// Retro mode's pixel gamepad (shown large without smoothing) and the console
// eras' cards. Used by the
// Collection, where the skins float before their poster, and by the puzzle
// trek, whose prize waits at the end of the track.
import { CanvasTexture, NearestFilter, SRGBColorSpace } from "three";
import { spriteFrame } from "./retro/cards";
import { STORM_KIT } from "./retro/kits";

/** Retro mode's token: a pixel gamepad, 26 by 16. */
export function gamepadCanvas() {
  const c = document.createElement("canvas");
  c.width = 26;
  c.height = 16;
  const g = c.getContext("2d")!;
  const px = (x: number, y: number, w: number, h: number, col: string) => {
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
  };
  px(3, 2, 20, 12, "#1b1530");
  px(2, 3, 22, 10, "#1b1530");
  px(4, 3, 18, 10, "#7a5cff");
  px(3, 4, 20, 8, "#7a5cff");
  px(4, 3, 18, 2, "#a891ff");
  px(6, 6, 2, 6, "#1b1530");
  px(4, 8, 6, 2, "#1b1530");
  px(17, 6, 2, 2, "#ff4f7a");
  px(20, 8, 2, 2, "#ffd84a");
  px(17, 10, 2, 2, "#4fe3ff");
  px(14, 8, 2, 2, "#5cff8a");
  px(11, 9, 2, 1, "#3b2d72");
  return c;
}

/** A mode's token by its item id ("mode:retro"). */
export function tokenCanvas(id: string) {
  if (/^mode:\d+bit$/.test(id)) return eraCanvas(+id.slice(5, -3));
  switch (id) {
    default:
      return gamepadCanvas();
  }
}

/** A pixel canvas as a texture, its pixels kept sharp. */
export function pixelTexture(c: HTMLCanvasElement) {
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.magFilter = t.minFilter = NearestFilter;
  return t;
}

/** The console eras' tokens: the Stormcourt's king as that machine drew him (a sprite for 8 and 16 bits; flat facets, a smooth gem or a glowing one for 32, 64 and 128), on a card with the era's name. */
function eraCanvas(era: number) {
  const pixel = era <= 16;
  const c = document.createElement("canvas");
  c.width = pixel ? 52 : 256;
  c.height = pixel ? 32 : 160;
  const g = c.getContext("2d")!;
  const bg = g.createLinearGradient(0, 0, 0, c.height);
  const tones: Record<number, [string, string]> = { 8: ["#2b2b4a", "#0a0a18"], 16: ["#5a3b8a", "#1a1038"], 32: ["#26324a", "#07090f"], 64: ["#3f8fd8", "#a8dcff"], 128: ["#141a3a", "#050814"] };
  const [top, bottom] = tones[era] ?? tones[16];
  bg.addColorStop(0, top);
  bg.addColorStop(1, bottom);
  g.fillStyle = bg;
  g.fillRect(0, 0, c.width, c.height);
  if (pixel) {
    // The king's sprite on a 52 by 32 card, a pixel to each of its own.
    const spr = spriteFrame(STORM_KIT, era as 8 | 16, "k", "w", "idle", 0);
    g.imageSmoothingEnabled = false;
    const sz = spr.width;
    g.drawImage(spr, 6, 32 - sz - (era === 8 ? 4 : 0));
    g.fillStyle = era === 8 ? "#e8e4f0" : "#ffd23a";
    for (let i = 0; i < String(era).length; i++) g.fillRect(30 + i * 8, 6, 6, 9);
    g.fillRect(30, 20, 20, 2);
    return c;
  }
  const cx = 128;
  const cy = 76;
  const gem = (r: number, n: number, rot: number) =>
    Array.from({ length: n }, (_, i) => [cx + Math.cos(rot + (i / n) * Math.PI * 2) * r, cy + Math.sin(rot + (i / n) * Math.PI * 2) * r * 1.15] as const);
  if (era === 32) {
    // Flat-shaded facets, as the first 3D consoles drew.
    const pts = gem(52, 6, -Math.PI / 2);
    const cols = ["#7a5cff", "#5a3fd0", "#a891ff", "#3b2d72", "#8a6cff", "#4a35a8"];
    pts.forEach((p, i) => {
      const q = pts[(i + 1) % pts.length];
      g.fillStyle = cols[i];
      g.beginPath();
      g.moveTo(cx, cy);
      g.lineTo(p[0], p[1]);
      g.lineTo(q[0], q[1]);
      g.closePath();
      g.fill();
    });
  } else if (era === 64) {
    // A smooth, bright, rounded gem with a soft shine.
    const gr = g.createRadialGradient(cx - 14, cy - 18, 4, cx, cy, 58);
    gr.addColorStop(0, "#ffffff");
    gr.addColorStop(0.35, "#ffd84a");
    gr.addColorStop(1, "#e0702a");
    g.fillStyle = gr;
    g.beginPath();
    g.arc(cx, cy, 52, 0, Math.PI * 2);
    g.fill();
  } else {
    // A glowing orb, haloed, as bloom made everything.
    const halo = g.createRadialGradient(cx, cy, 6, cx, cy, 90);
    halo.addColorStop(0, "rgba(160,220,255,0.9)");
    halo.addColorStop(0.5, "rgba(90,140,255,0.35)");
    halo.addColorStop(1, "rgba(90,140,255,0)");
    g.fillStyle = halo;
    g.fillRect(0, 0, 256, 160);
    const gr = g.createRadialGradient(cx - 10, cy - 12, 2, cx, cy, 38);
    gr.addColorStop(0, "#ffffff");
    gr.addColorStop(1, "#6a9cff");
    g.fillStyle = gr;
    g.beginPath();
    g.arc(cx, cy, 38, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = "#ffffff";
  g.font = "bold 26px system-ui, sans-serif";
  g.textAlign = "center";
  g.shadowColor = "rgba(0,0,0,0.7)";
  g.shadowBlur = 6;
  g.fillText(`${era}-BIT`, cx, 150);
  return c;
}

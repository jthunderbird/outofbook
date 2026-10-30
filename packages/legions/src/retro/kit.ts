// A tribe's retro kit: everything the console-era skins need to draw and act one tribe
// (its colors, its figures in 3D and as sprites, its animations and its choreography).
// The Stormcourt and the Thornwood each have one; the engine (cards, puppets, effects,
// the tribe wrapper in tribeRetro.ts) is the same for both.
import type { Action, Anim, Frame, Kind } from "./action";
import type { Era3d } from "./kit3d";
import type { Sprite } from "./kit2d";
import type { Pal, Role, Side } from "./palettes";
import type { SoundName } from "../sound";
import type { Moves, PixelEra } from "./sprites";
import type { Figure3d } from "./storm3d";

export interface RetroKit {
  /** The kit's own id, and the tribe it dresses (its id in the game). */
  id: "storm" | "thorn";
  tribeId: string;
  name: string;
  pal: Record<Side, Pal>;
  moves: Moves;
  figure3d(era: Era3d, role: Role, side: Side): Figure3d;
  sprite(era: PixelEra, role: Role, pal: Pal, anim: Anim, f: number, s: Sprite): void;
  action(role: Role, kind: Kind): Action;
  frame(a: Action, t: number): Frame;
  solo(role: Role, anim: Anim, t: number): Frame;
  /** When each kind of action makes which sound, in seconds into it. */
  cues: Record<Role, Record<Kind, [number, SoundName, number?][]>>;
  /** Where a camera shake lands on a take, in seconds. */
  shakes: Partial<Record<Role, number>>;
}

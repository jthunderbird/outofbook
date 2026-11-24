// The AI Master coach's side of a bot game: when it speaks, and the facts it is
// given. The app decides when (only after the player's mistake or blunder);
// Claude decides what to say. Each game is one conversation: the first turn
// carries the player's profile and repertoire, later turns add the moves since
// the coach last spoke and the engine's facts about the position.
import { Chess } from "chess.js";
import { fmtEval, lineWinPct, pvToSan, uciParams } from "./chess";
import type { Line, PosEval, Side, Verdict } from "./types";

/** The coach speaks only after a mistake or a blunder (inaccuracies and good moves stay quiet). */
export const COACH_VERDICTS: Verdict[] = ["mistake", "blunder"];
export const isCoachTrigger = (v?: Verdict) => !!v && COACH_VERDICTS.includes(v);

/** A critical moment: the best move was at least 10 win-% points ahead of the second (the "perfect" verdict's threshold). */
export function isCritical(before: PosEval, mover: Side): boolean {
  const [a, b] = before.lines;
  if (!a || !b) return false;
  return (lineWinPct(a) - lineWinPct(b)) * (mover === "w" ? 1 : -1) >= 10;
}

/** The game so far as numbered SAN ("1. e4 e5 2. Nf3"), from the start position. */
export function movesText(ucis: string[]): string {
  const c = new Chess();
  const out: string[] = [];
  ucis.forEach((u, i) => {
    if (i % 2 === 0) out.push(`${i / 2 + 1}.`);
    out.push(c.move(uciParams(u)).san);
  });
  return out.join(" ");
}

const sansFrom = (ucis: string[], from: number) => {
  const c = new Chess();
  return ucis.map((u) => c.move(uciParams(u)).san).slice(from);
};

export interface CoachProfile {
  color: Side;
  botDescription: string; // e.g. "Maia 1500, playing like your real opponents"
  userElo?: number;
  repertoireSummary: string; // the app's repertoire summary (openings, repeated bad moves)
  startUcis: string[]; // moves already on the board when the game started
}

/** The first turn of a game's conversation (sent with the first question or mistake). */
export function coachProfileText(p: CoachProfile): string {
  const side = p.color === "w" ? "White" : "Black";
  return [
    "Player profile",
    `- Plays ${side} in this training game against a bot: ${p.botDescription}.`,
    p.userElo ? `- Rating about ${p.userElo}.` : null,
    p.startUcis.length ? `- The game started from a position after: ${movesText(p.startUcis)}` : null,
    "",
    "Repertoire (from the player's imported games):",
    p.repertoireSummary,
  ]
    .filter((l) => l !== null)
    .join("\n");
}

export interface MistakeFacts {
  history: string[]; // uci moves from the start, up to and including the mistake
  sinceSpoke: number; // index in history of the first move the coach has not seen
  fenBefore: string;
  san: string;
  uci: string;
  mover: Side;
  verdict: Verdict;
  before: PosEval; // MultiPV 2 or more
  after: PosEval;
  timesPlayedBefore: number; // in the player's imported games (0: new move)
  opening?: string;
}

/** The turn sent when the player has just made a mistake or a blunder. */
export function mistakeTurnText(f: MistakeFacts): string {
  const best: Line = f.before.lines[0];
  const afterFen = new Chess(f.fenBefore);
  afterFen.move(uciParams(f.uci));
  const newMoves = sansFrom(f.history, f.sinceSpoke);
  return [
    `Mistake trigger. Moves since you last spoke: ${newMoves.join(" ") || "(none)"}`,
    `Full game so far: ${movesText(f.history)}`,
    f.opening ? `Opening: ${f.opening}` : "",
    `Position before the move (FEN): ${f.fenBefore}`,
    `The player (${f.mover === "w" ? "White" : "Black"}) played ${f.san}. Engine verdict: ${f.verdict}.`,
    `Engine eval before (White's view): ${fmtEval(best)}; after the move played: ${fmtEval(f.after.lines[0])}.`,
    `Engine best move: ${pvToSan(f.fenBefore, best.pv, 1)[0]}; best line: ${pvToSan(f.fenBefore, best.pv, 8).join(" ")}.`,
    f.after.lines[0]?.pv.length ? `Engine line after the move played: ${pvToSan(afterFen.fen(), f.after.lines[0].pv, 6).join(" ")}.` : "",
    isCritical(f.before, f.mover) ? "Critical moment: the best move was far better than the second best." : "",
    f.timesPlayedBefore > 0 ? `The player has played ${f.san} in this exact position in ${f.timesPlayedBefore} of their earlier games.` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

/** The turn sent when the player asks or challenges the coach. */
export function questionTurnText(question: string, history: string[], sinceSpoke: number, fen: string): string {
  const newMoves = sansFrom(history, sinceSpoke);
  return [
    `The player asks: ${question}`,
    newMoves.length ? `Moves since you last spoke: ${newMoves.join(" ")}` : "",
    `Full game so far: ${movesText(history) || "(no moves yet)"}`,
    `Current position (FEN): ${fen}`,
  ]
    .filter(Boolean)
    .join("\n");
}

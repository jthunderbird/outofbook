// Spoken moves and commands for Workout mode: turns what the recognizer heard
// ("knight takes e5", "g1 f3", "castle long", "b eight queen") into a legal move
// in the position, or a command. The vocabulary is Lichess's English voice-move
// grammar (lila ui/voice/grammar/move-en.json, AGPL-3.0), which also restricts
// what the in-page recognizer (Vosk) can hear. When nothing legal matches what was
// heard, Lichess's crowd-sourced substitutions (common mishearings with a cost,
// such as "d" heard for "g") are tried, up to a total cost of 1, as Lichess does.
import { Chess, type Move, type PieceSymbol, type Square } from "chess.js";
import grammar from "./data/voice-move-en.json";

interface Entry {
  in: string;
  tok: string;
  val?: string;
  tags: string[];
  subs?: { to: string; cost: number }[];
}

/** Words we add to Lichess's list: fillers people say between the parts of a move. */
const EXTRA_IGNORED = ["to", "from", "on", "at", "goes", "moves", "piece", "please"];

/** OutOfBook's own commands: the AI Master coach, and hands-free control of a paused game. */
const EXTRA_COMMANDS: [string, string][] = [
  ["coach", "coach"],
  ["question", "coach"],
  ["master", "coach"],
  ["why", "why"],
  ["repeat", "repeat"],
  ["say again", "repeat"],
  ["play on", "next"],
  ["take back", "takeback"],
  ["start listening", "mic-on"],
  ["new game", "new-game"],
];

const ENTRIES: Entry[] = [
  ...EXTRA_COMMANDS.map(([w, val]) => ({ in: w, tok: "", val, tags: ["command"] })),
  ...(grammar.entries as Entry[]),
  ...EXTRA_IGNORED.map((w) => ({ in: w, tok: "", val: "", tags: ["ignore"] })),
];

/** Every word the recognizer may hear, for Vosk's grammar (plus "[unk]" for anything else). */
export const VOICE_WORDS: string[] = [...new Set(ENTRIES.flatMap((e) => e.in.split(" "))), "[unk]"];

/** Whole phrases from the grammar, longest first, so "castle king side" wins over "castle". */
const PHRASES = ENTRIES.filter((e) => !e.tags.includes("part")).sort((a, b) => b.in.split(" ").length - a.in.split(" ").length);

type Tok =
  | { t: "file"; v: string }
  | { t: "rank"; v: string }
  | { t: "role"; v: PieceSymbol }
  | { t: "x" }
  | { t: "=" }
  | { t: "castle"; side?: "k" | "q" }
  | { t: "command"; v: string }
  | { t: "choice"; v: string };

function tokenize(text: string): { toks: Tok[]; unknown: string[] } {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  const toks: Tok[] = [];
  const unknown: string[] = [];
  for (let i = 0; i < words.length;) {
    // Typed or misheard SAN/UCI chunks ("e4", "nf3", "g1f3") count too.
    const w = words[i];
    const chunk = /^([nbrqkp])?([a-h])?([1-8])?([a-h][1-8])?$/.exec(w);
    if (w.length >= 2 && chunk && (chunk[3] || chunk[4])) {
      if (chunk[1]) toks.push({ t: "role", v: chunk[1] as PieceSymbol });
      if (chunk[2]) toks.push({ t: "file", v: chunk[2] });
      if (chunk[3]) toks.push({ t: "rank", v: chunk[3] });
      if (chunk[4]) toks.push({ t: "file", v: chunk[4][0] }, { t: "rank", v: chunk[4][1] });
      i++;
      continue;
    }
    const hit = PHRASES.find((p) => {
      const pw = p.in.split(" ");
      return pw.every((x, k) => words[i + k] === x);
    });
    if (!hit) {
      unknown.push(w);
      i++;
      continue;
    }
    i += hit.in.split(" ").length;
    const tags = hit.tags;
    const val = hit.val ?? hit.tok;
    if (tags.includes("ignore")) continue;
    if (tags.includes("file")) toks.push({ t: "file", v: val });
    else if (tags.includes("rank")) toks.push({ t: "rank", v: hit.tok });
    else if (tags.includes("role")) toks.push({ t: "role", v: hit.tok.toLowerCase() as PieceSymbol });
    else if (val === "x") toks.push({ t: "x" });
    else if (val === "=") toks.push({ t: "=" });
    else if (val === "castle") toks.push({ t: "castle" });
    else if (val === "O-O") toks.push({ t: "castle", side: "k" });
    else if (val === "O-O-O") toks.push({ t: "castle", side: "q" });
    else if (tags.includes("command")) toks.push({ t: "command", v: val });
    else if (tags.includes("choice")) toks.push({ t: "choice", v: val });
  }
  return { toks, unknown };
}

export interface VoiceMove {
  uci: string;
  san: string;
}

export type VoiceResult =
  | { kind: "move"; move: VoiceMove; guessed?: boolean }
  | { kind: "ambiguous"; options: VoiceMove[] }
  | { kind: "command"; command: string }
  | { kind: "choice"; choice: string }
  | { kind: "none"; reason: string };

const asMove = (m: Move): VoiceMove => ({ uci: m.from + m.to + (m.promotion ?? ""), san: m.san });

/** A grammar token back to a word ("g" -> "g", "8" -> "eight", "N" -> "knight"). */
const WORD_OF_TOK = new Map<string, string>();
for (const e of ENTRIES) if (e.tok && !e.tags.includes("phonetic") && !WORD_OF_TOK.has(e.tok)) WORD_OF_TOK.set(e.tok, e.in);
const SUBS = new Map(ENTRIES.filter((e) => e.subs?.length).map((e) => [e.in, e.subs!]));

/** Words for a substitution's target tokens ("e8" -> ["e", "eight"], "" -> []), or null if one has no word. */
const wordsOf = (to: string): string[] | null => {
  const out: string[] = [];
  for (const ch of to) {
    const w = WORD_OF_TOK.get(ch);
    if (!w) return null;
    out.push(w);
  }
  return out;
};

const MAX_COST = 1;

/** Resolves a heard phrase in the position `fen` (the side to move is the speaker). */
export function resolveVoice(text: string, fen: string): VoiceResult {
  const exact = resolveExact(text, fen);
  if (exact.kind !== "none") return exact;
  // Try the known mishearings: one or two substituted words, cheapest first.
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  const variants: { words: string[]; cost: number }[] = [];
  const subsAt = (ws: string[], from: number) =>
    ws.flatMap((w, i) =>
      i < from
        ? []
        : (SUBS.get(w) ?? []).flatMap((s) => {
            const rep = wordsOf(s.to);
            return rep ? [{ i, rep, cost: s.cost }] : [];
          }),
    );
  for (const a of subsAt(words, 0)) {
    const one = [...words.slice(0, a.i), ...a.rep, ...words.slice(a.i + 1)];
    variants.push({ words: one, cost: a.cost });
    // A second substitution after the first, within the budget.
    for (const b of subsAt(one, a.i + a.rep.length)) if (a.cost + b.cost <= MAX_COST) variants.push({ words: [...one.slice(0, b.i), ...b.rep, ...one.slice(b.i + 1)], cost: a.cost + b.cost });
  }
  let best: { cost: number; moves: Map<string, VoiceMove> } | undefined;
  for (const v of variants.sort((x, y) => x.cost - y.cost)) {
    if (v.cost > MAX_COST) continue;
    if (best && v.cost > best.cost + 1e-9) break;
    const r = resolveExact(v.words.join(" "), fen);
    if (r.kind !== "move") continue;
    best ??= { cost: v.cost, moves: new Map() };
    best.moves.set(r.move.uci, r.move);
  }
  if (!best) return exact;
  const moves = [...best.moves.values()];
  return moves.length === 1 ? { kind: "move", move: moves[0], guessed: true } : { kind: "ambiguous", options: moves };
}

function resolveExact(text: string, fen: string): VoiceResult {
  const { toks } = tokenize(text);
  if (!toks.length) return { kind: "none", reason: "nothing recognized" };
  const moveToks = toks.filter((t) => t.t !== "command" && t.t !== "choice");
  if (!moveToks.length) {
    const c = toks.find((t) => t.t === "command");
    if (c && c.t === "command") return { kind: "command", command: c.v };
    const ch = toks.find((t) => t.t === "choice");
    if (ch && ch.t === "choice") return { kind: "choice", choice: ch.v };
  }
  const legal = new Chess(fen).moves({ verbose: true });

  const castle = moveToks.find((t) => t.t === "castle");
  if (castle && castle.t === "castle") {
    // "castle king side" may come in as castle + role (king): read a side from it.
    let side = castle.side;
    const after = moveToks[moveToks.indexOf(castle) + 1];
    const before = moveToks[moveToks.indexOf(castle) - 1];
    for (const r of [after, before]) if (!side && r?.t === "role" && (r.v === "k" || r.v === "q")) side = r.v;
    const options = legal.filter((m) => (side ? m.flags.includes(side) : m.flags.includes("k") || m.flags.includes("q")));
    return pick(options);
  }

  // Group into squares, lone files and roles, keeping order.
  type Part = { t: "sq"; v: Square } | { t: "file"; v: string } | { t: "role"; v: PieceSymbol } | { t: "x" } | { t: "=" };
  const parts: Part[] = [];
  for (let i = 0; i < moveToks.length; i++) {
    const t = moveToks[i];
    const n = moveToks[i + 1];
    if (t.t === "file" && n?.t === "rank") {
      parts.push({ t: "sq", v: (t.v + n.v) as Square });
      i++;
    } else if (t.t === "file") parts.push({ t: "file", v: t.v });
    else if (t.t === "role" || t.t === "x" || t.t === "=") parts.push(t);
  }
  const squares = parts.filter((p) => p.t === "sq").map((p) => p.v as Square);
  const firstSq = parts.findIndex((p) => p.t === "sq");
  const lastSq = parts.length - 1 - [...parts].reverse().findIndex((p) => p.t === "sq");
  const xAt = parts.findIndex((p) => p.t === "x");
  const roles = parts.map((p, i) => [p, i] as const).filter(([p]) => p.t === "role") as [{ t: "role"; v: PieceSymbol }, number][];
  // The moving piece: a role before the first square or the capture word, or the first role said.
  const headEnd = Math.min(...[firstSq, xAt].filter((i) => i >= 0), parts.length);
  const piece = roles.find(([, i]) => i < headEnd)?.[0].v;
  // Promotion: a role after the last square (or after "promote").
  const promo = firstSq >= 0 ? roles.find(([, i]) => i > lastSq)?.[0].v : undefined;
  // Victim: a role right after "takes" when no square follows ("knight takes bishop").
  const victim = xAt >= 0 && !squares.length ? roles.find(([, i]) => i > xAt)?.[0].v : undefined;
  const fromFile = parts.find((p, i) => p.t === "file" && (firstSq < 0 || i < firstSq)) as { v: string } | undefined;
  const capture = xAt >= 0;

  let options = legal;
  if (squares.length >= 2) options = options.filter((m) => m.from === squares[0] && m.to === squares[1]);
  else if (squares.length === 1) options = options.filter((m) => m.to === squares[0]);
  else if (!capture && !fromFile) return { kind: "none", reason: "no square heard" };
  if (fromFile) options = options.filter((m) => m.from[0] === fromFile.v);
  if (capture) options = options.filter((m) => m.captured);
  if (victim) options = options.filter((m) => m.captured === victim);
  if (piece) options = options.filter((m) => m.piece === piece);
  else if (squares.length === 1 && !fromFile && !capture) {
    // "e4" with no piece named means a pawn, as in SAN; if no pawn can, any piece.
    // "takes d4" names no piece: every capture there stays a choice.
    const pawns = options.filter((m) => m.piece === "p");
    if (pawns.length) options = pawns;
  }
  if (promo && promo !== "p" && promo !== "k") options = options.filter((m) => m.promotion === promo);
  return pick(options);
}

function pick(options: Move[]): VoiceResult {
  if (options.length === 1) return { kind: "move", move: asMove(options[0]) };
  if (!options.length) return { kind: "none", reason: "no legal move matches" };
  return { kind: "ambiguous", options: options.map(asMove) };
}

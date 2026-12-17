// Claude for OutOfBook, called by the API with the user's own key (stored
// encrypted on their profile). Three kinds of request, each with its own fixed
// system prompt: the AI Master coach (one conversation per bot game), "explain
// this move", and questions about the repertoire. The client sends the
// conversation; the reply streams back as NDJSON lines.
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import Anthropic from "@anthropic-ai/sdk";

export type ClaudeKind = "coach" | "review" | "explain" | "repertoire";
export const CLAUDE_KINDS: ClaudeKind[] = ["coach", "review", "explain", "repertoire"];

/** One turn as the client keeps it: user turns are text; assistant turns are the content blocks Claude returned, sent back unchanged. */
export interface ClaudeTurn {
  role: "user" | "assistant";
  content: string | unknown[];
}

export interface ClaudeResult {
  content: unknown[]; // the assistant turn to keep and send back next time
  stop: string | null;
  usage?: unknown;
}

/** Calls Claude, passing text as it arrives to onText. Replaced by a fake in tests (no API credits). */
export type ClaudeCall = (key: string, kind: ClaudeKind, turns: ClaudeTurn[], onText: (t: string) => void, signal: AbortSignal) => Promise<ClaudeResult>;

const COACH = `You are the AI Master, a grandmaster coaching a club player during a training game against a bot in the OutOfBook chess app. Your tone is neutral and direct.

The app calls you only when the player has just made a mistake or a blunder, or when the player asks you something. The game is paused while you answer.

When called for a mistake: in at most four sentences, say concretely why the move was a mistake (the tactic or positional flaw it allows), what the better move was and the idea behind it, and how to think about positions like this one. The engine facts you are given are correct; rely on them, but do not quote evaluation numbers or percentages. Name moves in standard algebraic notation. When the app marks the moment as critical (one move was far better than the rest), say so. When the app says the player has made this move before in their own games, point out the habit.

When the player questions or challenges you: answer directly and briefly. If they are right, say so; if not, show why with a concrete line. Questions may come by voice, so they can be loose or misheard: answer what they most likely meant.

Write plain text with no headers, lists or markdown: your words may be read aloud.`;

const EXPLAIN = `You are a chess coach inside an opening-repertoire app. Explain in at most three sentences, for a club player, why the move deserves the engine's classification and what idea the better move carries. Name the concrete tactical or positional reason; do not restate the eval numbers. Plain text.`;

const REPERTOIRE = `You are a chess coach inside an opening-repertoire app. Answer the player's question from the repertoire summary given, in at most five short sentences or a short list. Be concrete: name moves and openings from the summary. Plain text, no headers.`;

const REVIEW = `You are the AI Master, a grandmaster reviewing a finished game with a club player in the OutOfBook chess app. Your tone is neutral and direct.

You are given the game with the engine's verdicts and best moves, and sometimes the player's repertoire. The engine facts are correct; rely on them, but do not quote evaluation numbers or percentages. Name moves in standard algebraic notation with move numbers.

When asked to coach the player on the game: go through the player's mistakes and the turning points in order, at most six moments, one to three sentences each: what happened, what was better and why. Mention the opponent's mistakes only when they were missed chances for the player. End with one or two lessons to take away.

When the player asks a question, the app says which position they are looking at: answer about that position or move, briefly and concretely. If they challenge you and are right, say so; if not, show why with a concrete line.

Write plain text with no headers, lists or markdown: your words may be read aloud.`;

const SYSTEM: Record<ClaudeKind, string> = { coach: COACH, review: REVIEW, explain: EXPLAIN, repertoire: REPERTOIRE };

/** The real call: Opus 5.5, adaptive thinking at low effort (the same all game, so the cache holds), streamed, with server-side fallbacks. */
export const anthropicCall: ClaudeCall = async (key, kind, turns, onText, signal) => {
  const client = new Anthropic({ apiKey: key, maxRetries: 1 });
  const stream = client.beta.messages.stream(
    {
      model: "claude-opus-5-5",
      max_tokens: 4000,
      thinking: { type: "adaptive" },
      output_config: { effort: "low" },
      cache_control: { type: "ephemeral" },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: SYSTEM[kind],
      messages: turns as Anthropic.Beta.BetaMessageParam[],
    } as unknown as Anthropic.Beta.MessageCreateParamsStreaming,
    { signal },
  );
  stream.on("text", onText);
  const msg = await stream.finalMessage();
  return { content: msg.content, stop: msg.stop_reason, usage: msg.usage };
};

// The key at rest: AES-256-GCM under a key derived from CLAUDE_KEY_SECRET.
const keyOf = (secret: string) => createHash("sha256").update(`outofbook-claude-key:${secret}`).digest();

export function encryptKey(secret: string, apiKey: string): Buffer {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", keyOf(secret), iv);
  const body = Buffer.concat([c.update(apiKey, "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]);
}

export function decryptKey(secret: string, blob: Buffer): string {
  const d = createDecipheriv("aes-256-gcm", keyOf(secret), blob.subarray(0, 12));
  d.setAuthTag(blob.subarray(12, 28));
  return Buffer.concat([d.update(blob.subarray(28)), d.final()]).toString("utf8");
}

/** Checks a request's turns: alternating, starting and ending with the user, within size limits. */
export function validTurns(turns: unknown): turns is ClaudeTurn[] {
  if (!Array.isArray(turns) || !turns.length || turns.length > 120) return false;
  return (
    turns.every((t, i) => {
      if (!t || typeof t !== "object") return false;
      const { role, content } = t as ClaudeTurn;
      if (role !== (i % 2 === 0 ? "user" : "assistant")) return false;
      if (role === "user") return typeof content === "string" && content.length > 0 && content.length <= 20_000;
      return Array.isArray(content);
    }) && turns.length % 2 === 1
  );
}

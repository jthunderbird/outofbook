// Claude in OutOfBook: "explain this move", questions about the repertoire, and
// the AI Master coach. Every call goes through our API, which holds the user's
// own Anthropic API key (saved on their profile) and streams the answer back.
// The engine already knows the numbers; Claude narrates the why.
import { API_BASE } from "./platform";
import { authHeaders } from "./server";

export interface ExplainInput {
  fen: string; // position before the move
  moveSan: string;
  mover: "w" | "b";
  verdict?: string;
  evalBefore?: string;
  evalAfter?: string;
  bestSan?: string;
  bestLineSan?: string[];
  afterLineSan?: string[];
  opening?: string;
  timesPlayed?: number;
  book?: string; // in / left / exhausted / after
}

const buildPrompt = (p: ExplainInput) => {
  const side = p.mover === "w" ? "White" : "Black";
  const lines = [`Position (FEN) before the move: ${p.fen}`, `Move played by ${side}: ${p.moveSan}`];
  if (p.opening) lines.push(`Opening: ${p.opening}`);
  if (p.book === "left") lines.push("This move left the named opening lines.");
  if (p.book === "in") lines.push("This move is part of a named opening line.");
  if (p.timesPlayed && p.timesPlayed > 1) lines.push(`The player has played this exact move in this position ${p.timesPlayed} times.`);
  if (p.verdict) lines.push(`Engine classification: ${p.verdict}`);
  if (p.evalBefore) lines.push(`Engine eval before (White's perspective, positive favors White): ${p.evalBefore}`);
  if (p.evalAfter) lines.push(`Engine eval after (White's perspective): ${p.evalAfter}`);
  if (p.bestSan) lines.push(`Engine's best move instead: ${p.bestSan}`);
  if (p.bestLineSan?.length) lines.push(`Engine's best continuation: ${p.bestLineSan.join(" ")}`);
  if (p.afterLineSan?.length) lines.push(`Engine's top line after the move played: ${p.afterLineSan.join(" ")}`);
  return lines.join("\n");
};

export type ClaudeKind = "coach" | "review" | "explain" | "repertoire";

/** One turn of a conversation: user turns are text, assistant turns are Claude's content blocks, kept and sent back unchanged. */
export interface ClaudeTurn {
  role: "user" | "assistant";
  content: string | unknown[];
}

export interface ClaudeReply {
  text: string;
  turn: ClaudeTurn; // the assistant turn to append to the conversation
}

/** Streams one answer from Claude through the API; onText gets the text as it arrives. Throws with a readable message. */
export async function streamClaude(kind: ClaudeKind, turns: ClaudeTurn[], onText?: (soFar: string) => void, signal?: AbortSignal): Promise<ClaudeReply> {
  const r = await fetch(`${API_BASE}/api/claude`, { method: "POST", headers: authHeaders(), body: JSON.stringify({ kind, turns }), signal });
  if (!r.ok || !r.body) {
    const e = (await r.json().catch(() => null)) as { error?: string } | null;
    throw new Error(e?.error ?? `AI request failed (HTTP ${r.status})`);
  }
  const reader = r.body.pipeThrough(new TextDecoderStream()).getReader();
  let buf = "";
  let text = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += value;
    let nl;
    while ((nl = buf.indexOf("\n")) >= 0) {
      const line = JSON.parse(buf.slice(0, nl)) as { t: "text" | "done" | "error"; v?: string; content?: unknown[]; stop?: string };
      buf = buf.slice(nl + 1);
      if (line.t === "text") {
        text += line.v;
        onText?.(text);
      } else if (line.t === "error") throw new Error(line.v);
      else if (line.t === "done") {
        if (line.stop === "refusal") throw new Error("Claude declined to answer this one.");
        return { text: text.trim(), turn: { role: "assistant", content: line.content ?? [{ type: "text", text }] } };
      }
    }
  }
  throw new Error("the AI answer was cut off");
}

export async function explainMove(input: ExplainInput, onText?: (s: string) => void): Promise<string> {
  return (await streamClaude("explain", [{ role: "user", content: buildPrompt(input) }], onText)).text;
}

/** Free-form question about the user's repertoire (chat layout), answered from a compact summary. */
export async function askRepertoire(question: string, summary: string, onText?: (s: string) => void): Promise<string> {
  return (await streamClaude("repertoire", [{ role: "user", content: `Repertoire summary:\n${summary}\n\nQuestion: ${question}` }], onText)).text;
}

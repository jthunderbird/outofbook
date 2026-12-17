// A stand-in for Claude in tests and on the dev stack (CLAUDE_FAKE=1): it streams
// a short canned answer that names the kind and echoes the last question, so the
// app's flow can be tested without spending the user's API credits.
import type { ClaudeCall } from "./claude.js";

export const fakeClaude: ClaudeCall = async (_key, kind, turns, onText) => {
  const last = turns[turns.length - 1].content as string;
  // The coach's first turn starts with the profile: echo the trigger or the question instead.
  const lines = last.split("\n");
  const firstLine = (lines.find((l) => /^(Mistake trigger|The player asks|Coach me)/.test(l)) ?? lines[0]).slice(0, 120);
  const text = `[fake ${kind}] ${firstLine}`;
  for (const part of text.match(/.{1,12}/gs) ?? []) {
    onText(part);
    await new Promise((r) => setTimeout(r, 5));
  }
  return { content: [{ type: "text", text }], stop: "end_turn" };
};

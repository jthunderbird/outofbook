// Client for the PoC API: account, saved games, shared eval cache.
import { getToken } from "./auth";
import { standardEval } from "./evalCache";
import { API_BASE } from "./platform";
import type { PosEval, RawGame } from "@outofbook/core/types";

export const authHeaders = (): Record<string, string> => {
  const h: Record<string, string> = { "Content-Type": "application/json" };
  const t = getToken();
  if (t) h.Authorization = `Bearer ${t}`;
  try {
    const dev = localStorage.getItem("devUser"); // PoC testing only; ignored unless the API runs with DEV_AUTH=1
    if (dev) h["X-Dev-User"] = dev;
  } catch {
    /* ignore */
  }
  return h;
};

/** A Lichess login (or the PoC dev user): the server will know who we are. */
export const hasAuth = () => {
  const h = authHeaders();
  return !!(h.Authorization || h["X-Dev-User"]);
};

export interface Me {
  username: string;
  unlimited: boolean;
  savedGames: number;
  limit: number | null;
  claudeKey: { last4: string } | null; // the user's Anthropic API key, if saved (never the key itself)
}

/** Saves the user's Anthropic API key on their profile (shared by web and the Android apps). */
export async function saveClaudeKey(key: string): Promise<{ last4: string } | { error: string }> {
  const r = await fetch(`${API_BASE}/api/claude-key`, { method: "PUT", headers: authHeaders(), body: JSON.stringify({ key }) }).catch(() => null);
  if (!r) return { error: "cannot reach the server" };
  return r.json();
}

export async function removeClaudeKey(): Promise<boolean> {
  const r = await fetch(`${API_BASE}/api/claude-key`, { method: "DELETE", headers: authHeaders() }).catch(() => null);
  return !!r?.ok;
}

/** "Report" on an AI answer (stored on the server for review). */
export async function reportAi(kind: string, answer: string, context?: unknown, reason?: string): Promise<boolean> {
  const r = await fetch(`${API_BASE}/api/ai-reports`, { method: "POST", headers: authHeaders(), body: JSON.stringify({ kind, answer, context, reason }) }).catch(() => null);
  return !!r?.ok;
}

export async function me(): Promise<Me | null> {
  const r = await fetch(`${API_BASE}/api/me`, { headers: authHeaders() }).catch(() => null);
  return r?.ok ? r.json() : null;
}

export async function saveGames(games: RawGame[]): Promise<{ saved: number } | { error: string }> {
  const r = await fetch(`${API_BASE}/api/games`, { method: "PUT", headers: authHeaders(), body: JSON.stringify(games) });
  return r.json();
}

/** Deletes the account and everything the server keeps for it (games, model); shared evals are not personal and stay. */
export async function deleteAccount(): Promise<boolean> {
  const r = await fetch(`${API_BASE}/api/me`, { method: "DELETE", headers: authHeaders() }).catch(() => null);
  return !!r?.ok;
}

export async function loadSavedGames(): Promise<RawGame[]> {
  const r = await fetch(`${API_BASE}/api/games`, { headers: authHeaders() });
  return r.ok ? r.json() : [];
}

export async function serverEvals(keys: string[], minDepth: number): Promise<Record<string, PosEval>> {
  const out: Record<string, PosEval> = {};
  for (let i = 0; i < keys.length; i += 1000) {
    const r = await fetch(`${API_BASE}/api/evals/get`, { method: "POST", headers: authHeaders(), body: JSON.stringify({ keys: keys.slice(i, i + 1000), minDepth }) }).catch(() => null);
    if (r?.ok) for (const [k, e] of Object.entries((await r.json()) as Record<string, PosEval>)) out[k] = standardEval(k, e);
  }
  return out;
}

// Writes are batched and flushed every few seconds.
let queue: { key: string; eval: PosEval }[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;
export function shareEval(key: string, e: PosEval, canWrite: boolean) {
  if (!canWrite) return;
  queue.push({ key, eval: e });
  if (!timer)
    timer = setTimeout(async () => {
      const batch = queue;
      queue = [];
      timer = null;
      await fetch(`${API_BASE}/api/evals/put`, { method: "POST", headers: authHeaders(), body: JSON.stringify(batch) }).catch(() => {});
    }, 3000);
}

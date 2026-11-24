// Whether the logged-in user has an Anthropic API key saved on their profile,
// shared by every component that offers Claude (asked once, then kept).
import { useSyncExternalStore } from "react";
import { hasAuth, me } from "./server";

export type KeyState = { status: "unknown" } | { status: "no-login" } | { status: "none" } | { status: "set"; last4: string };

let state: KeyState = { status: "unknown" };
const subs = new Set<() => void>();
const set = (s: KeyState) => {
  state = s;
  subs.forEach((f) => f());
};

let asked = false;
export function refreshClaudeKey() {
  asked = true;
  if (!hasAuth()) return set({ status: "no-login" });
  void me().then((m) => set(m?.claudeKey ? { status: "set", last4: m.claudeKey.last4 } : { status: m ? "none" : "no-login" }));
}
export const setClaudeKeyState = set;

export function useClaudeKey(): KeyState {
  if (!asked) refreshClaudeKey();
  return useSyncExternalStore(
    (f) => (subs.add(f), () => subs.delete(f)),
    () => state,
  );
}

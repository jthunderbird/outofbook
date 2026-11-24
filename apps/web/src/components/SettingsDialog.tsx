import { useState } from "react";
import { MODES, useDesign } from "../design/design";
import { IS_CAPACITOR } from "../lib/platform";
import { setClaudeKeyState, useClaudeKey } from "../lib/claudeKey";
import { deleteAccount, hasAuth, removeClaudeKey, saveClaudeKey } from "../lib/server";
import type { Settings } from "../lib/settings";
import type { Verdict } from "@outofbook/core/types";
import { Button, Dialog, Field, Input, Seg, Switch } from "./ui";

const num = (v: string, min: number, max: number) => Math.max(min, Math.min(max, Math.round(+v || 0)));

export function SettingsDialog({ open, value, onClose }: { open: boolean; value: Settings; onClose: (s?: Settings) => void }) {
  const [s, setS] = useState(value);
  const { design, setDesign } = useDesign();
  const toggleV = (v: Verdict, on: boolean) => setS({ ...s, whoCaresVerdicts: on ? [...s.whoCaresVerdicts, v] : s.whoCaresVerdicts.filter((x) => x !== v) });
  return (
    <Dialog
      open={open}
      onClose={() => onClose()}
      title="Settings"
      footer={
        <>
          <Button variant="ghost" onClick={() => onClose()}>
            Cancel
          </Button>
          <Button variant="primary" onClick={() => onClose(s)}>
            Save
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        <section className="flex flex-col gap-3">
          <div className="ui-h2">Appearance</div>
          <Field label="Theme" hint="Applies right away.">
            <Seg value={design.mode} onChange={(mode) => setDesign({ mode })} options={MODES} />
          </Field>
        </section>
        <section className="flex flex-col gap-3">
          <div className="ui-h2">Analysis</div>
          {!IS_CAPACITOR && (
            <Field label="Engine" hint="Used for all analysis. Full is stronger and slower; it downloads 113 MB once.">
              <Seg
                value={s.engineBuild}
                onChange={(engineBuild) => setS({ ...s, engineBuild })}
                options={[
                  ["lite", "Stockfish 18 lite (7 MB)"],
                  ["full", "Stockfish 18 (113 MB)"],
                ]}
              />
            </Field>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Field label="Review: live engine depth (0 = until stopped)">
              <Input type="number" value={s.reviewDepth} onChange={(e) => setS({ ...s, reviewDepth: num(e.target.value, 0, 40) })} />
            </Field>
            <Field label="Review: engine lines">
              <Input type="number" value={s.reviewLines} onChange={(e) => setS({ ...s, reviewLines: num(e.target.value, 1, 5) })} />
            </Field>
            <Field label="Engine depth">
              <Input type="number" value={s.depth} onChange={(e) => setS({ ...s, depth: num(e.target.value, 6, 30) })} />
            </Field>
            <Field label="Engine workers (0 = auto)">
              <Input type="number" value={s.poolSize} onChange={(e) => setS({ ...s, poolSize: num(e.target.value, 0, 32) })} />
            </Field>
            <Field label="Cloud eval up to ply">
              <Input type="number" value={s.cloudMaxPly} onChange={(e) => setS({ ...s, cloudMaxPly: num(e.target.value, 0, 60) })} />
            </Field>
            <Field label="Moves analyzed after book ends (plies)" hint="Changing this rebuilds the repertoire.">
              <Input type="number" value={s.pliesAfterBook} onChange={(e) => setS({ ...s, pliesAfterBook: num(e.target.value, 0, 40) })} />
            </Field>
          </div>
          <Switch checked={s.useCloud} onChange={(v) => setS({ ...s, useCloud: v })} label="Use Lichess cloud eval" />
        </section>
        <section className="flex flex-col gap-3">
          <div className="ui-h2">Lists</div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Min games (starting value for all lists)">
              <Input type="number" value={s.minGames} onChange={(e) => setS({ ...s, minGames: num(e.target.value, 1, 1000) })} />
            </Field>
            <Field label="Earliest move (who cares)" hint="Earlier moves are mostly move-order tricks.">
              <Input type="number" value={s.whoCaresMinMove} onChange={(e) => setS({ ...s, whoCaresMinMove: num(e.target.value, 1, 40) })} />
            </Field>
          </div>
          <div className="text-sm">"Book? Who cares" shows out-of-book moves rated:</div>
          <div className="flex flex-wrap gap-4">
            {(["splendid", "perfect", "best", "excellent"] as Verdict[]).map((v) => (
              <Switch key={v} checked={s.whoCaresVerdicts.includes(v)} onChange={(on) => toggleV(v, on)} label={v} />
            ))}
          </div>
        </section>
        <ClaudeKeySection oldKey={s.claudeKey} onOldKeyMoved={() => setS({ ...s, claudeKey: "" })} />
        <AccountSection />
      </div>
    </Dialog>
  );
}

/**
 * The user's Anthropic API key, saved on their profile so the web app and the Android apps share it.
 * Write-only: the server keeps it encrypted and shows only its last 4 characters. A key saved in this
 * browser by an earlier version can be moved to the profile.
 */
function ClaudeKeySection({ oldKey, onOldKeyMoved }: { oldKey: string; onOldKeyMoved: () => void }) {
  const key = useClaudeKey();
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const save = async (k: string, moved?: boolean) => {
    setBusy(true);
    setErr(null);
    const r = await saveClaudeKey(k.trim());
    setBusy(false);
    if ("error" in r) return setErr(r.error);
    setClaudeKeyState({ status: "set", last4: r.last4 });
    setInput("");
    if (moved) onOldKeyMoved();
  };
  const remove = async () => {
    setBusy(true);
    if (await removeClaudeKey()) setClaudeKeyState({ status: "none" });
    setBusy(false);
  };
  return (
    <section className="flex flex-col gap-3" data-testid="claude-key-section">
      <div className="ui-h2">Claude (AI Master)</div>
      <div className="text-sm text-muted">
        Your own Anthropic API key powers the AI Master coach, "Ask Claude" and questions about your repertoire. It is saved encrypted on your OutOfBook profile, so the web app and the Android apps
        share it, and usage is billed to your Anthropic account (about 10 cents for a coached game).
      </div>
      {key.status === "no-login" ? (
        <div className="text-sm">Log in with Lichess to save a key on your profile.</div>
      ) : key.status === "set" ? (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span>
            Key saved: <span className="num">sk-ant-…{key.last4}</span>
          </span>
          <Button size="sm" variant="ghost" onClick={remove} disabled={busy}>
            Remove
          </Button>
        </div>
      ) : (
        <Field label={key.status === "none" ? "Anthropic API key" : "Anthropic API key (checking…)"}>
          <div className="flex gap-2">
            <Input type="password" value={input} onChange={(e) => setInput(e.target.value)} placeholder="sk-ant-…" autoComplete="off" data-testid="claude-key-input" />
            <Button size="sm" variant="primary" onClick={() => save(input)} disabled={busy || !input.trim()}>
              Save key
            </Button>
          </div>
        </Field>
      )}
      {oldKey && key.status !== "no-login" && key.status !== "set" && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span>This browser has a key from an earlier version.</span>
          <Button size="sm" variant="ghost" onClick={() => save(oldKey, true)} disabled={busy}>
            Move it to my profile
          </Button>
        </div>
      )}
      {err && <div className="text-sm text-bad">{err}</div>}
    </section>
  );
}

/** Privacy, source code (AGPL-3.0) and deleting the account with everything the server keeps for it. */
function AccountSection() {
  const [confirm, setConfirm] = useState(false);
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");
  const remove = async () => {
    setState("busy");
    if (!(await deleteAccount())) return setState("failed");
    // This device's copy goes too: the login, the games, the model and the cached evals.
    try {
      localStorage.removeItem("lichessToken");
    } catch {
      /* private mode */
    }
    indexedDB.deleteDatabase("outofbook");
    location.replace("/");
  };
  return (
    <section className="flex flex-col gap-3" data-testid="account-section">
      <div className="ui-h2">Account and privacy</div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <a className="ui-link" href="https://outofbook.net/privacy.html" target="_blank" rel="noreferrer">
          Privacy policy
        </a>
        <a className="ui-link" href="https://github.com/jthunderbird/outofbook" target="_blank" rel="noreferrer">
          Source code (AGPL-3.0)
        </a>
      </div>
      {hasAuth() && (
        <div className="flex flex-wrap items-center gap-2">
          {!confirm ? (
            <Button size="sm" variant="ghost" onClick={() => setConfirm(true)}>
              Delete my account and data
            </Button>
          ) : (
            <>
              <span className="text-sm">Delete your saved games and repertoire from the server and this device? This cannot be undone.</span>
              <Button size="sm" variant="primary" onClick={remove} disabled={state === "busy"}>
                {state === "busy" ? "Deleting…" : "Yes, delete everything"}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setConfirm(false)}>
                Cancel
              </Button>
              {state === "failed" && (
                <span className="text-sm" style={{ color: "var(--bad)" }}>
                  Could not reach the server. Try again when online.
                </span>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}

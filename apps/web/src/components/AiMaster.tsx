// The AI Master: Claude Opus as a grandmaster coach in bot games (AI mode).
// It speaks only after the player's mistake or blunder (the game pauses while it
// answers) and whenever the player asks. One conversation per game, through our
// API with the key saved on the user's profile.
import { useRef, useState } from "react";
import { Loader2, Send, Sparkles } from "lucide-react";
import { coachProfileText, mistakeTurnText, questionTurnText, type CoachProfile, type MistakeFacts } from "@outofbook/core/coach";
import { streamClaude, type ClaudeTurn } from "../lib/claude";
import { ReportAi } from "./ReportAi";
import { Alert, Card, Input } from "./ui";

export interface CoachNote {
  id: number;
  kind: "mistake" | "question";
  ply?: number; // the mistake's ply
  label: string; // "12. Qh5 (mistake)" or the question
  text: string;
  busy: boolean;
  err?: string;
}

export interface AiMasterOptions {
  profile: () => CoachProfile;
  /** Text as it streams in (Workout mode speaks it), and once more when done. */
  onText?: (note: CoachNote, done: boolean) => void;
}

export function useAiMaster({ profile, onText }: AiMasterOptions) {
  const [notes, setNotes] = useState<CoachNote[]>([]);
  const turns = useRef<ClaudeTurn[]>([]);
  const seen = useRef(0); // moves of the game the coach has been told about
  const nextId = useRef(1);
  const asked = useRef(new Set<number>()); // plies already sent as mistakes
  const busy = notes.some((n) => n.busy);
  const cb = useRef(onText);
  cb.current = onText;

  const send = async (text: string, note: Omit<CoachNote, "id" | "text" | "busy">) => {
    const id = nextId.current++;
    let cur: CoachNote = { ...note, id, text: "", busy: true };
    const put = (n: CoachNote) => {
      cur = n;
      setNotes((ns) => (ns.some((x) => x.id === id) ? ns.map((x) => (x.id === id ? n : x)) : [...ns, n]));
    };
    put(cur);
    const content = turns.current.length ? text : `${coachProfileText(profile())}\n\n${text}`;
    const convo: ClaudeTurn[] = [...turns.current, { role: "user", content }];
    try {
      const r = await streamClaude("coach", convo, (soFar) => {
        put({ ...cur, text: soFar });
        cb.current?.(cur, false);
      });
      turns.current = [...convo, r.turn];
      put({ ...cur, text: r.text, busy: false });
    } catch (e) {
      put({ ...cur, busy: false, err: e instanceof Error ? e.message : String(e) });
    }
    cb.current?.(cur, true);
  };

  return {
    notes,
    busy,
    /** Ask about the player's mistake at this ply (once per ply). */
    mistake(f: Omit<MistakeFacts, "sinceSpoke">, label: string, ply: number) {
      if (asked.current.has(ply)) return;
      asked.current.add(ply);
      const text = mistakeTurnText({ ...f, sinceSpoke: Math.min(seen.current, f.history.length) });
      seen.current = f.history.length;
      void send(text, { kind: "mistake", ply, label });
    },
    question(q: string, history: string[], fen: string) {
      const text = questionTurnText(q, history, Math.min(seen.current, history.length), fen);
      seen.current = history.length;
      void send(text, { kind: "question", label: q });
    },
    hasAsked: (ply: number) => asked.current.has(ply),
    noteFor: (ply: number) => notes.find((n) => n.kind === "mistake" && n.ply === ply),
    reset() {
      turns.current = [];
      seen.current = 0;
      asked.current.clear();
      setNotes([]);
    },
  };
}

export type AiMaster = ReturnType<typeof useAiMaster>;

/** The coach's notes in game order, with a box to ask the AI Master anything. */
export function CoachPanel({ ai, onAsk, onJump, listening }: { ai: AiMaster; onAsk: (q: string) => void; onJump: (ply: number) => void; listening?: boolean }) {
  const [q, setQ] = useState("");
  const submit = () => {
    if (!q.trim() || ai.busy) return;
    onAsk(q.trim());
    setQ("");
  };
  return (
    <Card data-testid="coach-panel">
      <div className="mb-2 flex items-center gap-2">
        <Sparkles size={15} style={{ color: "var(--accent)" }} />
        <div className="ui-h2 flex-1">AI Master</div>
        {ai.busy && <Loader2 size={14} className="animate-spin text-muted" />}
      </div>
      {!ai.notes.length && <div className="text-sm text-muted">Quiet while you play well. The AI Master speaks up after a mistake or a blunder, and answers whatever you ask.</div>}
      <div className="flex max-h-[24rem] flex-col gap-3 overflow-y-auto">
        {ai.notes.map((n) => (
          <div key={n.id} className="text-sm" data-testid="coach-note">
            <button className="mb-0.5 text-left text-xs font-semibold text-muted hover:text-fg" onClick={() => n.ply !== undefined && onJump(n.ply + 1)} disabled={n.ply === undefined}>
              {n.kind === "question" ? `You: ${n.label}` : n.label}
            </button>
            {n.text ? <div className="leading-relaxed whitespace-pre-wrap">{n.text}</div> : n.busy ? <div className="text-muted">Thinking…</div> : null}
            {n.err && (
              <Alert tone="bad" className="mt-1">
                {n.err}
              </Alert>
            )}
            {!n.busy && n.text && (
              <div className="mt-0.5">
                <ReportAi kind="coach" answer={n.text} context={{ label: n.label }} />
              </div>
            )}
          </div>
        ))}
      </div>
      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={listening ? 'Ask, or say "coach" then your question' : "Ask the AI Master…"} data-testid="coach-input" />
        <button type="submit" className="ui-btn ui-btn-secondary ui-btn-icon" disabled={!q.trim() || ai.busy} aria-label="Ask">
          <Send size={15} />
        </button>
      </form>
    </Card>
  );
}

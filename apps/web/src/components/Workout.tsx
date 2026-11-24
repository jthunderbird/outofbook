// Workout mode: play a bot game hands-free. The app listens all game for moves
// said in the usual ways ("knight f3", "e takes d5", "castle long", "b8 queen")
// and for commands, says the bot's moves, and with AI mode reads the AI Master's
// comments aloud. "Coach" (or "question") lets the next sentence go to the AI
// Master as a free-form question.
import { useEffect, useRef, useState } from "react";
import { Mic, MicOff } from "lucide-react";
import { finishedSentences, sanToSpeech } from "@outofbook/core/speech";
import { resolveVoice, type VoiceMove } from "@outofbook/core/voiceMove";
import { Voice, type VoiceMode, type VoiceStatus } from "../lib/voice";
import type { CoachNote } from "./AiMaster";
import { Progress } from "./ui";

export interface WorkoutHandlers {
  fen: () => string | null; // the live position, or null with no game on
  myTurn: () => boolean;
  stopped: () => boolean; // paused after a mistake, waiting for "take back" or "play on"
  aiOn: () => boolean;
  play: (uci: string) => void;
  takeback: () => void;
  playOn: () => void;
  resign: () => void;
  newGame: () => void;
  ask: (question: string) => void;
}

type Pending = { type: "confirm"; move: VoiceMove } | { type: "choose"; options: VoiceMove[] } | { type: "resign" } | null;

const NUMBERS = ["one", "two", "three", "four", "five", "six", "seven", "eight"];
const YES = /\b(yes|yeah|yep|confirm|accept|correct|right)\b/;
const NO = /\b(no|nope|cancel|wrong|clear|decline|abort)\b/;

const HELP = "Say moves like knight f3, e takes d5, castle, or b8 queen. Say take back, play on, resign, repeat, or new game. With the AI Master on, say coach, then your question, or why.";

export function useWorkout(enabled: boolean, h: WorkoutHandlers) {
  const [status, setStatus] = useState<VoiceStatus>({ state: "off" });
  const [heard, setHeard] = useState<{ text: string; did: string } | null>(null);
  const [partial, setPartial] = useState("");
  const [muted, setMuted] = useState(false);
  const voice = useRef<Voice | null>(null);
  const pending = useRef<Pending>(null);
  const lastSaid = useRef("");
  const spoken = useRef(new Map<number, number>()); // coach note id -> sentences already spoken
  const hRef = useRef(h);
  hRef.current = h;
  const mutedRef = useRef(muted);
  mutedRef.current = muted;

  const say = (text: string) => {
    lastSaid.current = text;
    return voice.current?.say(text);
  };

  const onPhrase = (text: string, mode: VoiceMode) => {
    const hh = hRef.current;
    const v = voice.current;
    setPartial("");
    if (mode === "free") {
      v?.setMode("grammar");
      setHeard({ text, did: "question for the AI Master" });
      hh.ask(text);
      return;
    }
    const p = pending.current;
    // An answer to the app's own question comes first.
    if (p) {
      if (p.type === "choose") {
        const i = NUMBERS.findIndex((n) => new RegExp(`\\b${n}\\b`).test(text));
        if (i >= 0 && p.options[i]) {
          pending.current = null;
          setHeard({ text, did: p.options[i].san });
          return hh.play(p.options[i].uci);
        }
      } else if (YES.test(text)) {
        pending.current = null;
        if (p.type === "confirm") {
          setHeard({ text, did: p.move.san });
          return hh.play(p.move.uci);
        }
        setHeard({ text, did: "resigned" });
        return hh.resign();
      }
      if (NO.test(text)) {
        pending.current = null;
        setHeard({ text, did: "cancelled" });
        void say("Okay.");
        return;
      }
    }
    if (mutedRef.current) {
      if (/start listening/.test(text)) {
        setMuted(false);
        void say("Listening.");
      }
      return;
    }
    const fen = hh.fen();
    if (!fen) return;
    const r = resolveVoice(text, fen);
    if (r.kind === "command") {
      setHeard({ text, did: r.command });
      switch (r.command) {
        case "takeback":
          return hh.takeback();
        case "next":
          return hh.playOn();
        case "resign":
          pending.current = { type: "resign" };
          return void say("Resign? Say yes or no.");
        case "mic-off":
          setMuted(true);
          return void say("Stopped listening. Say start listening to continue.");
        case "repeat":
          return void say(lastSaid.current || "Nothing to repeat.");
        case "new-game":
          return hh.newGame();
        case "help":
        case "vocabulary":
          return void say(HELP);
        case "coach":
          if (!hh.aiOn()) return void say("The AI Master is off. Turn on AI mode to ask questions.");
          v?.setMode("free");
          return void say("Go ahead.");
        case "why":
          if (!hh.aiOn()) return void say("The AI Master is off.");
          return hh.ask("Why? Explain the last move and what I should be thinking about now.");
        default:
          return;
      }
    }
    if (r.kind === "choice") return;
    if (hh.stopped()) {
      setHeard({ text, did: "paused" });
      return void say("Say take back, or play on.");
    }
    if (!hh.myTurn()) {
      setHeard({ text, did: "not your move" });
      return;
    }
    if (r.kind === "move") {
      if (r.guessed) {
        pending.current = { type: "confirm", move: r.move };
        setHeard({ text, did: `${r.move.san}?` });
        return void say(`${sanToSpeech(r.move.san)}? Say yes or no.`);
      }
      setHeard({ text, did: r.move.san });
      return hh.play(r.move.uci);
    }
    if (r.kind === "ambiguous") {
      const options = r.options.slice(0, NUMBERS.length);
      pending.current = { type: "choose", options };
      setHeard({ text, did: `which: ${options.map((o) => o.san).join(", ")}` });
      return void say(`Which one? ${options.map((o, i) => `${NUMBERS[i]}, ${sanToSpeech(o.san)}`).join(". ")}.`);
    }
    setHeard({ text, did: "not understood" });
    void say("Sorry?");
  };

  /** Starts listening; call from a click (browsers need a gesture for the microphone and audio). */
  const start = async () => {
    if (voice.current) return;
    const v = new Voice({ onPhrase: (t, m) => onPhrase(t, m), onPartial: setPartial, onStatus: setStatus });
    voice.current = v;
    try {
      await v.start();
      v.listen(true);
      void say("Workout mode on. Say help for the commands.");
    } catch {
      voice.current = null;
    }
  };
  const stop = () => {
    voice.current?.close();
    voice.current = null;
    pending.current = null;
  };
  useEffect(() => {
    if (!enabled) stop();
  }, [enabled]);
  useEffect(() => () => stop(), []);

  return {
    status,
    heard,
    partial,
    muted,
    setMuted,
    start,
    stop,
    active: () => !!voice.current,
    /** The bot's move, said out loud. */
    announce(san: string) {
      if (voice.current) void say(sanToSpeech(san));
    },
    say: (text: string) => void say(text),
    /** The AI Master's comment, spoken sentence by sentence as it streams in. */
    coachText(note: CoachNote, done: boolean) {
      if (!voice.current) return;
      const [sentences, rest] = finishedSentences(note.text);
      const from = spoken.current.get(note.id) ?? 0;
      const todo = sentences.slice(from);
      if (done && rest.trim()) todo.push(rest.trim());
      spoken.current.set(note.id, from + todo.length);
      for (const s of todo) void say(s);
      if (done && note.err) void say("The AI Master could not answer.");
      if (done && note.kind === "mistake" && hRef.current.stopped()) void say("Take back, or play on?");
    },
  };
}

export type Workout = ReturnType<typeof useWorkout>;

/** The microphone line under the board: what it heard and what it did. */
export function WorkoutBar({ w }: { w: Workout }) {
  const s = w.status;
  return (
    <div className="flex items-center gap-2 rounded-ui border px-2.5 py-1.5 text-sm" style={{ borderColor: "var(--border)" }} data-testid="workout-bar">
      <button
        className="ui-btn ui-btn-ghost ui-btn-icon ui-btn-sm"
        onClick={() => (s.state === "off" || s.state === "error" ? void w.start() : w.setMuted(!w.muted))}
        aria-label={w.muted ? "Start listening" : "Stop listening"}
        title={w.muted ? "Start listening" : "Stop listening"}
      >
        {s.state === "ready" && !w.muted ? <Mic size={16} style={{ color: s.listening ? "var(--good)" : undefined }} /> : <MicOff size={16} />}
      </button>
      <div className="min-w-0 flex-1 truncate">
        {s.state === "loading" ? (
          <span className="flex items-center gap-2">
            Loading speech… <Progress className="w-24" value={s.pct} />
          </span>
        ) : s.state === "error" ? (
          <span className="text-bad">{s.message} Tap the microphone to try again.</span>
        ) : s.state === "off" ? (
          <span className="text-muted">Workout mode: tap the microphone to start.</span>
        ) : w.muted ? (
          <span className="text-muted">Not listening. Say "start listening" or tap the microphone.</span>
        ) : w.partial ? (
          <span className="text-muted">{w.partial}…</span>
        ) : w.heard ? (
          <span>
            “{w.heard.text}” <span className="text-muted">→ {w.heard.did}</span>
          </span>
        ) : (
          <span className="text-muted">{s.listening ? "Listening: say your move." : "Speaking…"}</span>
        )}
      </div>
    </div>
  );
}

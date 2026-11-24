// Workout mode's voice: hands-free listening and speaking for bot games.
//
// Listening runs in the page with Vosk (@lichess-org/vosk-browser, Apache-2.0)
// and its small English model: offline, free, the same on the web, the TWA and
// the Capacitor app (where the model is bundled). Two recognizers share the
// microphone: one limited to the chess grammar (moves and commands, as Lichess
// does it), and one free-form for questions to the AI Master.
//
// Speaking uses the browser's speechSynthesis, or Android's own text-to-speech
// in the Capacitor app (its WebView has no speechSynthesis). The microphone is
// paused while the app speaks, so it never hears itself.
import { TextToSpeech } from "@capacitor-community/text-to-speech";
import { VOICE_WORDS } from "@outofbook/core/voiceMove";
import { IS_CAPACITOR } from "./platform";

export const VOSK_MODEL = "/vosk/model-en-us-0.15.tgz";
const MODEL_BYTES = 41_184_862;

export type VoiceMode = "grammar" | "free";
export type VoiceStatus = { state: "off" } | { state: "loading"; pct: number } | { state: "ready"; listening: boolean } | { state: "error"; message: string };

interface Rec {
  on(e: "result" | "partialresult", f: (m: { result: { text?: string; partial?: string } }) => void): void;
  acceptWaveform(b: AudioBuffer): void;
  retrieveFinalResult(): void;
  remove(): void;
}
interface VoskClient {
  KaldiRecognizer: new (rate: number, grammar?: string) => Rec;
  terminate(): void;
}

export interface VoiceEvents {
  onPhrase: (text: string, mode: VoiceMode) => void;
  onPartial?: (text: string) => void;
  onStatus: (s: VoiceStatus) => void;
}

export class Voice {
  private client?: VoskClient;
  private recs?: Record<VoiceMode, Rec>;
  private node?: ScriptProcessorNode;
  private ctx?: AudioContext;
  private stream?: MediaStream;
  private mode: VoiceMode = "grammar";
  private wanted = false; // listening, as the game wants it
  private speaking = 0; // utterances queued or playing
  private queue: Promise<void> = Promise.resolve();
  private closed = false;

  constructor(private ev: VoiceEvents) {}

  /** Downloads the model (cached by the browser; bundled in the app), opens the microphone. */
  async start(): Promise<void> {
    this.ev.onStatus({ state: "loading", pct: 0 });
    try {
      const r = await fetch(VOSK_MODEL);
      if (!r.ok || !r.body) throw new Error(`speech model: HTTP ${r.status}`);
      const total = Number(r.headers.get("content-length")) || MODEL_BYTES;
      const reader = r.body.getReader();
      const chunks: Uint8Array[] = [];
      let got = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        got += value.length;
        this.ev.onStatus({ state: "loading", pct: Math.min(99, Math.round((100 * got) / total)) });
      }
      if (this.closed) return;
      const modelUrl = URL.createObjectURL(new Blob(chunks as BlobPart[], { type: "application/gzip" }));
      // Vosk's client is a self-contained file in public/; loaded as a blob, since the
      // Vite dev server refuses to import JS from public/.
      const src = await (await fetch("/vosk/vosk.wasm.js")).text();
      const vosk = (await import(/* @vite-ignore */ URL.createObjectURL(new Blob([src], { type: "text/javascript" })))) as { createVoskClient(o: object): Promise<VoskClient> };
      const abs = (p: string) => new URL(p, location.href).href;
      this.client = await vosk.createVoskClient({ modelUrl, workerUrl: abs("/vosk/vosk.worker.js"), wasmUrl: abs("/vosk/vosk.wasm"), logLevel: -1 });
      URL.revokeObjectURL(modelUrl);
      if (this.closed) return this.client.terminate();

      this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 } });
      this.ctx = new AudioContext();
      const rate = this.ctx.sampleRate;
      this.recs = { grammar: new this.client.KaldiRecognizer(rate, JSON.stringify(VOICE_WORDS)), free: new this.client.KaldiRecognizer(rate) };
      for (const mode of ["grammar", "free"] as VoiceMode[]) {
        this.recs[mode].on("result", (m) => {
          const text = m.result.text?.trim();
          if (text && text !== "[unk]" && mode === this.mode && this.live()) this.ev.onPhrase(text, mode);
        });
        this.recs[mode].on("partialresult", (m) => m.result.partial && mode === this.mode && this.ev.onPartial?.(m.result.partial));
      }
      // About 170 ms buffers, as Lichess uses.
      this.node = this.ctx.createScriptProcessor(2 ** Math.ceil(Math.log2(rate / 8)), 1, 1);
      this.ctx.createMediaStreamSource(this.stream).connect(this.node);
      this.node.connect(this.ctx.destination);
      this.node.onaudioprocess = (e) => {
        if (this.live()) this.recs![this.mode].acceptWaveform(e.inputBuffer);
      };
      this.status();
    } catch (e) {
      const message = e instanceof DOMException && e.name === "NotAllowedError" ? "Microphone access was refused." : e instanceof Error ? e.message : String(e);
      this.ev.onStatus({ state: "error", message });
      throw e;
    }
  }

  private live = () => this.wanted && this.speaking === 0 && !this.closed;
  private status = () => this.recs && this.ev.onStatus({ state: "ready", listening: this.live() });

  /** Listen (true) or not; while the app speaks it does not listen either way. */
  listen(on: boolean) {
    if (this.wanted && !on) this.recs?.[this.mode].retrieveFinalResult();
    this.wanted = on;
    void this.ctx?.resume();
    this.status();
  }

  /** "grammar" for moves and commands, "free" for one question to the coach. */
  setMode(mode: VoiceMode) {
    if (mode === this.mode) return;
    this.recs?.[this.mode].retrieveFinalResult();
    this.mode = mode;
  }
  get currentMode() {
    return this.mode;
  }

  /** Speaks text; utterances queue up, and the microphone is paused until the last one ends. */
  say(text: string): Promise<void> {
    const t = text.trim();
    if (!t) return this.queue;
    this.speaking++;
    this.status();
    this.queue = this.queue
      .then(() => speak(t))
      .finally(() => {
        this.speaking--;
        this.status();
      });
    return this.queue;
  }

  /** Stops speaking now (the queue is dropped). */
  async hush() {
    if (IS_CAPACITOR) await TextToSpeech.stop().catch(() => {});
    else window.speechSynthesis?.cancel();
  }

  close() {
    this.closed = true;
    void this.hush();
    if (this.node) this.node.onaudioprocess = null;
    this.stream?.getTracks().forEach((t) => t.stop());
    void this.ctx?.close();
    this.recs?.grammar.remove();
    this.recs?.free.remove();
    this.client?.terminate();
    this.ev.onStatus({ state: "off" });
  }
}

function speak(text: string): Promise<void> {
  if (IS_CAPACITOR) return TextToSpeech.speak({ text, lang: "en-US", rate: 1.0 }).catch(() => {});
  return new Promise((res) => {
    const s = window.speechSynthesis;
    if (!s) return res();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-US";
    // Chrome sometimes never fires "end": a time limit from the text's length.
    const timer = setTimeout(res, 2000 + text.length * 90);
    u.onend = u.onerror = () => {
      clearTimeout(timer);
      res();
    };
    s.speak(u);
  });
}

// AI Master PoC 3: the voice test page (voice-test.html, dev stack only).
// Reports what the browser or app supports, speaks with speechSynthesis, runs the
// Workout mode phrase set through Vosk (in the page, offline, Lichess's grammar),
// tries the browser's free-form SpeechRecognition, and posts the results to the
// dev API log.
import { Chess } from "chess.js";
import { resolveVoice, VOICE_WORDS } from "@outofbook/core/voiceMove";
import { VOICE_PROMPTS } from "@outofbook/core/voicePrompts";

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const results: Record<string, unknown> = { at: new Date().toISOString(), ua: navigator.userAgent };
const log = (line: string) => ($("log").textContent += line + "\n");

// 1. Capabilities.
type AnyWin = typeof window & { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown; Capacitor?: { getPlatform(): string; isNativePlatform(): boolean } };
const w = window as AnyWin;
const caps: [string, string | boolean][] = [
  ["Platform", w.Capacitor?.isNativePlatform() ? `Capacitor (${w.Capacitor.getPlatform()})` : document.referrer.startsWith("android-app://") ? "TWA (Android app)" : "Browser"],
  ["speechSynthesis", "speechSynthesis" in window],
  ["SpeechRecognition", !!(w.SpeechRecognition || w.webkitSpeechRecognition)],
  ["getUserMedia (microphone)", !!navigator.mediaDevices?.getUserMedia],
  ["AudioContext", "AudioContext" in window],
  ["WebAssembly", typeof WebAssembly === "object"],
  ["crossOriginIsolated", self.crossOriginIsolated],
];
results.caps = Object.fromEntries(caps);
const voices = () => (window.speechSynthesis?.getVoices() ?? []).filter((v) => v.lang.startsWith("en"));
const renderCaps = () => {
  $("caps").innerHTML = [...caps, ["English voices", String(voices().length)] as [string, string]]
    .map(([k, v]) => `<tr><td>${k}</td><td class="${v === false ? "bad" : v === true ? "ok" : ""}">${v === true ? "yes" : v === false ? "no" : v}</td></tr>`)
    .join("");
};
renderCaps();
window.speechSynthesis?.addEventListener?.("voiceschanged", () => {
  renderCaps();
  results.englishVoices = voices().map((v) => `${v.name} (${v.lang}${v.localService ? ", local" : ", network"})`);
});

// 2. Speaking. Resolves when the utterance ends.
function say(text: string): Promise<void> {
  return new Promise((res) => {
    if (!window.speechSynthesis) return res();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-US";
    u.onend = () => res();
    u.onerror = () => res();
    window.speechSynthesis.speak(u);
  });
}
$("speak").onclick = async () => {
  const t0 = performance.now();
  await say("Knight takes e5, check.");
  await say("Bf4 hangs the bishop: the knight on d5 already covers f4. Bishop b3 was better.");
  const ms = Math.round(performance.now() - t0);
  results.tts = { ok: true, ms };
  $("speakOut").textContent = `Spoken in ${ms} ms. Did you hear both lines? (If not, note it.)`;
  log(`tts: ${ms} ms`);
};

// 3. Vosk.
interface Rec {
  on(e: "result" | "partialresult", f: (m: { result: { text?: string; partial?: string } }) => void): void;
  acceptWaveform(b: AudioBuffer): void;
  retrieveFinalResult(): void;
}
interface VoskClient {
  KaldiRecognizer: new (rate: number, grammar?: string) => Rec;
}
let rec: Rec | undefined;
let node: ScriptProcessorNode | undefined;
let listening = false;
const listen = (on: boolean) => {
  if (!node || !rec) return;
  if (on && !listening) node.onaudioprocess = (e) => rec!.acceptWaveform(e.inputBuffer);
  if (!on && listening) {
    node.onaudioprocess = null;
    rec.retrieveFinalResult();
  }
  listening = on;
};

$("load").onclick = async () => {
  $<HTMLButtonElement>("load").disabled = true;
  const t0 = performance.now();
  try {
    // Fetch the model ourselves for a progress bar; the browser cache keeps it for the next load.
    const prog = $<HTMLProgressElement>("prog");
    prog.hidden = false;
    const r = await fetch("/vosk/model-en-us-0.15.tgz");
    const total = Number(r.headers.get("content-length")) || 41_184_862;
    const reader = r.body!.getReader();
    const chunks: Uint8Array[] = [];
    let got = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      got += value.length;
      prog.value = (100 * got) / total;
    }
    const tDownload = Math.round(performance.now() - t0);
    const modelUrl = URL.createObjectURL(new Blob(chunks as BlobPart[], { type: "application/gzip" }));
    // The Vite dev server refuses to import JS from public/, so it is loaded as a blob
    // (the file is self-contained: no imports of its own).
    const voskSrc = await (await fetch("/vosk/vosk.wasm.js")).text();
    const voskUrl = URL.createObjectURL(new Blob([voskSrc], { type: "text/javascript" }));
    const vosk = (await import(/* @vite-ignore */ voskUrl)) as { createVoskClient(o: object): Promise<VoskClient> };
    const client = await vosk.createVoskClient({ modelUrl, workerUrl: new URL("/vosk/vosk.worker.js", location.href).href, wasmUrl: new URL("/vosk/vosk.wasm", location.href).href, logLevel: -1 });
    const tModel = Math.round(performance.now() - t0);

    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 } });
    const ctx = new AudioContext();
    rec = new client.KaldiRecognizer(ctx.sampleRate, JSON.stringify(VOICE_WORDS));
    const bufSize = 2 ** Math.ceil(Math.log2(ctx.sampleRate / 8)); // about 170 ms, as Lichess
    node = ctx.createScriptProcessor(bufSize, 1, 1);
    ctx.createMediaStreamSource(stream).connect(node);
    node.connect(ctx.destination);
    rec.on("partialresult", (m) => m.result.partial && ($("heard").textContent = m.result.partial + "…"));
    rec.on("result", (m) => m.result.text && onHeard(m.result.text));
    const tReady = Math.round(performance.now() - t0);
    results.vosk = { downloadMs: tDownload, modelReadyMs: tModel, micReadyMs: tReady, sampleRate: ctx.sampleRate, words: VOICE_WORDS.length };
    $("loadOut").innerHTML = `<span class="ok">Ready.</span> Download ${tDownload} ms, model ${tModel} ms, microphone ${tReady} ms (from the click), ${ctx.sampleRate} Hz.`;
    log(`vosk ready: download ${tDownload} ms, model ${tModel} ms, mic ${tReady} ms`);
    $("test").hidden = false;
    showPrompt();
  } catch (e) {
    results.vosk = { error: String(e) };
    $("loadOut").innerHTML = `<span class="bad">Failed: ${e}</span>`;
    log(`vosk failed: ${e}`);
  }
};

// The phrase run.
const runs: { say: string; expect: string; heard: string; got: string; pass: boolean; ms: number }[] = [];
results.runs = runs;
let i = 0;
let running = false;
let selfHearing = true;
let promptAt = 0;

const pieces: Record<string, string> = { K: "♔", Q: "♕", R: "♖", B: "♗", N: "♘", P: "♙", k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟" };
const drawBoard = (fen: string) => {
  const c = new Chess(fen);
  const rows = c.board().map((row) => row.map((sq) => (sq ? pieces[sq.color === "w" ? sq.type.toUpperCase() : sq.type] : "·")).join(""));
  $("board").innerHTML = rows.join("<br>") + `<div class="muted" style="font-size:13px">${c.turn() === "w" ? "White" : "Black"} to move</div>`;
};
function showPrompt() {
  const p = VOICE_PROMPTS[i];
  if (!p) {
    running = false;
    listen(false);
    const passed = runs.filter((r) => r.pass).length;
    $("prompt").textContent = "Done";
    $("verdict").innerHTML = `<b>${passed} / ${runs.length} passed.</b> Press Send below.`;
    log(`run done: ${passed}/${runs.length}`);
    return;
  }
  $("count").textContent = `Prompt ${i + 1} of ${VOICE_PROMPTS.length}`;
  drawBoard(p.fen);
  $("prompt").textContent = p.say;
  $("heard").textContent = "";
  promptAt = performance.now();
}
const asText = (r: ReturnType<typeof resolveVoice>) =>
  r.kind === "move"
    ? r.move.san
    : r.kind === "command"
      ? `cmd:${r.command}`
      : r.kind === "choice"
        ? `choice:${r.choice}`
        : r.kind === "ambiguous"
          ? `ambiguous:${r.options.map((o) => o.san).join(",")}`
          : `none:${r.reason}`;

async function onHeard(text: string) {
  if (!running) {
    $("heard").textContent = text;
    return;
  }
  const p = VOICE_PROMPTS[i];
  const got = asText(resolveVoice(text, p.fen));
  const pass = got === p.expect;
  const ms = Math.round(performance.now() - promptAt);
  runs.push({ say: p.say, expect: p.expect, heard: text, got, pass, ms });
  $("heard").textContent = text;
  $("verdict").innerHTML = pass ? `<span class="ok">✓ ${got}</span>` : `<span class="bad">✗ got ${got}, expected ${p.expect}</span>`;
  log(`${pass ? "PASS" : "FAIL"} "${p.say}" heard "${text}" -> ${got}`);
  i++;
  if (selfHearing) {
    // Hands-free: the mic pauses while the app speaks, so it must not hear itself.
    listen(false);
    await say(pass ? got.replace("cmd:", "").replace("choice:", "") : "Again");
    if (!pass) i--;
    listen(running);
  }
  setTimeout(showPrompt, 300);
}
$("start").onclick = () => {
  running = true;
  listen(true);
  showPrompt();
};
$("skip").onclick = () => {
  runs.push({ say: VOICE_PROMPTS[i]?.say ?? "", expect: VOICE_PROMPTS[i]?.expect ?? "", heard: "", got: "skipped", pass: false, ms: 0 });
  i++;
  showPrompt();
};
$("stop").onclick = () => {
  running = false;
  listen(false);
};
$("speakEach").onclick = () => {
  selfHearing = !selfHearing;
  $("speakEach").textContent = `Also test self-hearing: ${selfHearing ? "ON" : "OFF"}`;
};

// 4. Free-form browser recognition.
$("free").onclick = () => {
  const SR = (w.SpeechRecognition || w.webkitSpeechRecognition) as
    | (new () => {
        lang: string;
        interimResults: boolean;
        start(): void;
        onresult: (e: { results: { 0: { transcript: string } }[] }) => void;
        onerror: (e: { error: string }) => void;
      })
    | undefined;
  if (!SR) {
    results.freeForm = { supported: false };
    $("freeOut").innerHTML = `<span class="bad">Not supported here.</span>`;
    return;
  }
  const r = new SR();
  r.lang = "en-US";
  r.interimResults = false;
  const t0 = performance.now();
  r.onresult = (e) => {
    const text = e.results[0][0].transcript;
    results.freeForm = { supported: true, text, ms: Math.round(performance.now() - t0) };
    $("freeOut").textContent = `Heard: "${text}"`;
    log(`free-form: "${text}"`);
  };
  r.onerror = (e) => {
    results.freeForm = { supported: true, error: e.error };
    $("freeOut").innerHTML = `<span class="bad">Error: ${e.error}</span>`;
  };
  $("freeOut").textContent = "Listening… ask something like “why was my bishop move bad?”";
  r.start();
};

// 5. Send.
$("send").onclick = async () => {
  try {
    const r = await fetch("/api/poc/log", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ page: "voice-test", ...results }) });
    $("sendOut").textContent = r.ok ? "Sent." : `Not sent (HTTP ${r.status}).`;
  } catch (e) {
    $("sendOut").textContent = `Not sent: ${e}`;
  }
};

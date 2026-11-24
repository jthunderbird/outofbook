// Downloads the engine and model files the web app serves from apps/web/public/
// (kept out of git: about 176 MB). Every file is pinned to an exact upstream
// version and checked against its SHA-256; files already present with the
// right hash are skipped. Run: npm run assets
//
// Licences: Stockfish.js (GPL-3.0), onnxruntime-web (MIT), Maia 3 model and
// worker from CSSLab/maia-platform-frontend (GPL-3.0), Vosk in the browser
// (@lichess-org/vosk-browser, Apache-2.0) and Vosk's small English model
// (vosk-model-small-en-us-0.15, Apache-2.0), as Lichess serves it.
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const PUBLIC = join(dirname(fileURLToPath(import.meta.url)), "../apps/web/public");
const MAIA = "https://raw.githubusercontent.com/CSSLab/maia-platform-frontend";
const LIFAT = "https://raw.githubusercontent.com/lichess-org/lifat/445b5cafda38995d330fe8978c620db314c9a7ef";

/** Each file comes from a direct URL, or from a file inside an npm tarball. */
const ASSETS = [
  {
    to: "engines/stockfish-18/stockfish-18-lite-single.js",
    npm: "stockfish@18.0.7",
    file: "bin/stockfish-18-lite-single.js",
    sha256: "2278005057f381491f1c9bb3e44c9f5920b3a00bef9759e33cc6582769a1f1fe",
  },
  {
    to: "engines/stockfish-18/stockfish-18-lite-single.wasm",
    npm: "stockfish@18.0.7",
    file: "bin/stockfish-18-lite-single.wasm",
    sha256: "a8fbc05ec6920b56d7485826dcb02c5ffd2826bcbf751cf973046f237a9096f1",
  },
  // The full build (113 MB): offered as "Stockfish 18" next to lite, as Chesskit does.
  {
    to: "engines/stockfish-18/stockfish-18-single.js",
    npm: "stockfish@18.0.7",
    file: "bin/stockfish-18-single.js",
    sha256: "0c745dded6825d54a925095aa2698b38d95895b02e4c3560e9dc4e2af36163af",
  },
  {
    to: "engines/stockfish-18/stockfish-18-single.wasm",
    npm: "stockfish@18.0.7",
    file: "bin/stockfish-18-single.wasm",
    sha256: "f611ac05ddb248fe975a4f180ac9fec7f7fb650f8f17f5fe4230fcc0fe6419c7",
  },
  { to: "ort/ort.wasm.min.js", npm: "onnxruntime-web@1.23.0", file: "dist/ort.wasm.min.js", sha256: "aec37bf5b223afd8ac358e6647369c724cc08727c258760bb88e4f6ce69ab68f" },
  { to: "ort/ort-wasm-simd-threaded.mjs", npm: "onnxruntime-web@1.23.0", file: "dist/ort-wasm-simd-threaded.mjs", sha256: "c0bc2244e2c95fbf39a5eccb595bca31defb9eefdffa6f9ce0325a1c47524461" },
  { to: "ort/ort-wasm-simd-threaded.wasm", npm: "onnxruntime-web@1.23.0", file: "dist/ort-wasm-simd-threaded.wasm", sha256: "3260fcdb33b4fc4ec33e89caf392e13625823e01049d3bf32c38464f9dbfe14c" },
  {
    to: "maia3/maia3_simplified.onnx",
    url: `${MAIA}/0013cc8e6ec52c88f5b3d694781d4cc8427cb91a/public/maia3/maia3_simplified.onnx`,
    sha256: "405bf76c15727dad8728b352c06a8f3c1b80fb2760e8d666b32485c63d75b856",
  },
  {
    to: "maia3/LICENSE-maia-platform-frontend.txt",
    url: `${MAIA}/31fd9fb3515293b68f5717b4f564578faada2461/LICENSE`,
    sha256: "3972dc9744f6499f0f9b2dbf76696f2ae7ad8af9b23dde66d6af86c9dfb36986",
  },
  // Workout mode: speech recognition in the page, as Lichess's voice moves (41 MB model).
  { to: "vosk/vosk.wasm.js", npm: "@lichess-org/vosk-browser@0.0.3", file: "dist/vosk.wasm.js", sha256: "aed4ff5ffd57d5c8ecf46104abbaf878e17df015723b14bd5c75832ae0b64a19" },
  { to: "vosk/vosk.worker.js", npm: "@lichess-org/vosk-browser@0.0.3", file: "dist/vosk.worker.js", sha256: "24c215a4e2ab2288541596f43c8fd789b4c23c9a1ebe8e09e16da871176a82eb" },
  { to: "vosk/vosk.wasm", npm: "@lichess-org/vosk-browser@0.0.3", file: "dist/vosk.wasm", sha256: "e2a33196eacd6cd7d863392f877b9360664d7614ce97cddf9de5b5e637e2ccf9" },
  // .tgz, not .tar.gz: Android packaging un-gzips assets named *.gz (the URL would 404 in the app).
  { to: "vosk/model-en-us-0.15.tgz", url: `${LIFAT}/vosk/model-en-us-0.15.tar.gz`, sha256: "f0b24bb92a48ca575b6a96500d6b543f0f079c573dfe85bbe16001fc0404e1d8" },
];

const sha = (buf) => createHash("sha256").update(buf).digest("hex");

async function download(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
  return Buffer.from(await r.arrayBuffer());
}

const tarballs = new Map(); // npm spec -> extracted package dir
async function fromNpm(spec, file) {
  if (!tarballs.has(spec)) {
    const at = spec.lastIndexOf("@"); // scoped names start with @ too
    const [name, version] = [spec.slice(0, at), spec.slice(at + 1)];
    const dir = mkdtempSync(join(tmpdir(), "oob-assets-"));
    writeFileSync(join(dir, "p.tgz"), await download(`https://registry.npmjs.org/${name}/-/${name.split("/").pop()}-${version}.tgz`));
    execFileSync("tar", ["xzf", "p.tgz"], { cwd: dir });
    tarballs.set(spec, join(dir, "package"));
  }
  return readFileSync(join(tarballs.get(spec), file));
}

let fetched = 0;
for (const a of ASSETS) {
  const target = join(PUBLIC, a.to);
  if (existsSync(target) && sha(readFileSync(target)) === a.sha256) continue;
  const buf = a.url ? await download(a.url) : await fromNpm(a.npm, a.file);
  const got = sha(buf);
  if (got !== a.sha256) throw new Error(`${a.to}: SHA-256 ${got}, expected ${a.sha256}`);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, buf);
  fetched++;
  console.log(`fetched ${a.to} (${(buf.length / 1e6).toFixed(1)} MB)`);
}
for (const dir of tarballs.values()) rmSync(dirname(dir), { recursive: true, force: true });
console.log(fetched ? `assets: ${fetched} fetched, all verified` : "assets: all present and verified");

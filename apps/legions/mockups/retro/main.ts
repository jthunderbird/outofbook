// Retro skins for the Stormcourt: its king, queen, bishop, knight, rook and pawn
// redrawn once per console era (8, 16, 32, 64, 128-bit), under the game's own
// figures for reference. Everything is drawn in code; no models or images are
// loaded for the retro versions.
import { LegionsScene } from "@outofbook/legions/scene";
import { tribe } from "@outofbook/legions/tribes";
import { ROLES, type Role } from "@outofbook/legions/retro/palettes";
import { board, mount3d, type Source } from "./solid";
import type { Era3d } from "@outofbook/legions/retro/kit3d";
import type { Anim, Kind } from "@outofbook/legions/retro/action";
import { KITS, THORN_KIT } from "@outofbook/legions/retro/kits";
import { PixelStage } from "./pixel";
import { Stage3d } from "./stage3d";

/** The tribe being shown: ?tribe=stormcourt (the default) or ?tribe=thornwood. */
const KIT = KITS[new URLSearchParams(location.search).get("tribe") ?? ""] ?? THORN_KIT;
board.pal = KIT.pal.w;
const { action, frame, solo } = { action: KIT.action, frame: KIT.frame, solo: KIT.solo };

interface Section {
  title: string;
  blurb: string;
  mount: (wrap: HTMLElement) => void;
}

/** The game's own Stormcourt playing the same action on a real board: the reference for every era. */
const FENS: Record<string, [string, string, string]> = {
  "k-move": ["4k3/8/8/8/8/8/8/4K3 w - - 0 1", "e1e2", "4k3/8/8/8/8/8/4K3/8 b - - 1 1"],
  "k-take": ["4k3/8/8/8/8/8/4p3/4K3 w - - 0 1", "e1e2", "4k3/8/8/8/8/8/4K3/8 b - - 0 1"],
  "q-move": ["4k3/8/8/8/8/8/8/3QK3 w - - 0 1", "d1d4", "4k3/8/8/8/3Q4/8/8/4K3 b - - 1 1"],
  "q-take": ["4k3/8/8/8/3p4/8/8/3QK3 w - - 0 1", "d1d4", "4k3/8/8/8/3Q4/8/8/4K3 b - - 0 1"],
  "b-move": ["4k3/8/8/8/8/8/8/2B1K3 w - - 0 1", "c1f4", "4k3/8/8/8/5B2/8/8/4K3 b - - 1 1"],
  "b-take": ["4k3/8/8/8/5p2/8/8/2B1K3 w - - 0 1", "c1f4", "4k3/8/8/8/5B2/8/8/4K3 b - - 0 1"],
  "n-move": ["4k3/8/8/8/8/8/8/1N2K3 w - - 0 1", "b1c3", "4k3/8/8/8/8/2N5/8/4K3 b - - 1 1"],
  "n-take": ["4k3/8/8/8/8/2p5/8/1N2K3 w - - 0 1", "b1c3", "4k3/8/8/8/8/2N5/8/4K3 b - - 0 1"],
  "r-move": ["4k3/8/8/8/8/8/8/R3K3 w - - 0 1", "a1a5", "4k3/8/8/R7/8/8/8/4K3 b - - 1 1"],
  "r-take": ["4k3/8/8/p7/8/8/8/R3K3 w - - 0 1", "a1a5", "4k3/8/8/R7/8/8/8/4K3 b - - 0 1"],
  "p-move": ["4k3/8/8/8/8/8/4P3/4K3 w - - 0 1", "e2e3", "4k3/8/8/8/8/4P3/8/4K3 b - - 0 1"],
  "p-take": ["4k3/8/8/8/8/3p4/4P3/4K3 w - - 0 1", "e2d3", "4k3/8/8/8/8/3P4/8/4K3 b - - 0 1"],
};
async function realStage(el: HTMLElement) {
  const t = tribe(KIT.tribeId);
  const scene = new LegionsScene(el);
  scene.setTribes({ w: t, b: t });
  await t.ready?.();
  let timer = 0;
  return (role: Role, kind: Kind) => {
    const [from, uci, to] = FENS[`${role}-${kind}`];
    clearTimeout(timer);
    scene.setPosition(from);
    timer = window.setTimeout(() => scene.setPosition(to, uci), 500);
  };
}

const stripMount = (wrap: HTMLElement, era: 8 | 16) => {
  const st = new PixelStage(era, KIT, "strip");
  wrap.appendChild(st.canvas);
  const draw = (ms: number) => {
    requestAnimationFrame(draw);
    st.renderStrip(ms / 1000);
  };
  draw(0);
  const fit = () => {
    const k = Math.max(1, Math.floor(wrap.clientWidth / st.canvas.width));
    st.canvas.style.width = `${st.canvas.width * k}px`;
    st.canvas.style.margin = "0 auto";
  };
  fit();
  addEventListener("resize", fit);
};
const stormMount = (era: Era3d) => (wrap: HTMLElement) =>
  mount3d(era, wrap, (role, side) => {
    const f = KIT.figure3d(era, role, side);
    let clock = Math.random() * 5;
    f.pose("idle", clock, 0);
    return {
      root: f.root,
      update: (ms) => {
        clock += ms / 1000;
        f.pose("idle", clock, 0);
      },
    };
  });

const SECTIONS: Section[] = [
  {
    title: `${KIT.name} today`,
    blurb: "The game's own figures, for reference. Dark side behind, light side in front: king, queen, bishop, knight, rook, pawn.",
    mount: (wrap) => {
      const t = tribe(KIT.tribeId);
      const source: Source = (role, side) => {
        const f = t.figure(role, side);
        f.root.rotation.y = 0;
        return { root: f.root, update: (ms) => f.update(ms) };
      };
      mount3d(
        "orig",
        wrap,
        source,
        Promise.resolve(t.ready?.()).then(() => undefined),
      );
    },
  },
  {
    title: "Retro-8",
    blurb: "NES / Dragon Quest. 16x16 figures in flat colors with a black outline and one step of shade, in profile, with two-frame idles and walks. The two armies face each other.",
    mount: (wrap) => stripMount(wrap, 8),
  },
  {
    title: "Retro-16",
    blurb: "SNES / Chrono Trigger. 32x32 figures with five-tone dithered shading and colored outlines, in profile, with fuller walk, attack and cast animations.",
    mount: (wrap) => stripMount(wrap, 16),
  },
  { title: "Retro-32", blurb: "PlayStation / Final Fantasy VII. About 500 triangles a figure, 32px painted textures, flat shading.", mount: stormMount("ps1") },
  { title: "Retro-64", blurb: "Nintendo 64 / Super Mario 64. About 700 triangles a figure, 64px painted textures, smooth shading.", mount: stormMount("n64") },
  { title: "Retro-128", blurb: "PlayStation 2 / Final Fantasy X. About 3,000 triangles a figure, 256px painted textures, image-based light and bloom.", mount: stormMount("ps2") },
];

/** The moves-and-takes section: one action, played in all five eras side by side. */
function actionsSection(root: HTMLElement) {
  const sec = document.createElement("section");
  const h = document.createElement("h2");
  h.textContent = "Moves and takes";
  const p = document.createElement("p");
  p.textContent =
    "Each piece's move and take, remade by hand in every era: the rook is torn down and rebuilt (and dropped through a portal to take), the bishop travels by lightning, the knight gallops and cuts, the queen opens a pit of fire, the king withers, the pawn marches and chops.";
  const bar = document.createElement("div");
  bar.className = "bar";
  sec.append(h, p, bar);
  const grid = document.createElement("div");
  grid.className = "stages";
  sec.appendChild(grid);
  root.appendChild(sec);

  const names: Record<Role, string> = { k: "King", q: "Queen", b: "Bishop", n: "Knight", r: "Rook", p: "Pawn" };
  let role: Role = "r";
  let kind: Kind = "take";
  let loop = true;
  let t = 0;
  let hold = 0;
  let paused = false;
  let soloAnim: string | null = null;
  const btns: HTMLButtonElement[] = [];
  const sync = () =>
    btns.forEach((b) =>
      b.classList.toggle(
        "on",
        (soloAnim === null && b.dataset.kind === kind) || b.dataset.role === role || (b.dataset.loop !== undefined && loop) || (b.dataset.anim !== undefined && b.dataset.anim === soloAnim),
      ),
    );
  let realPlay: ((r: Role, k: Kind) => void) | null = null;
  const start = (r: Role, k: Kind) => {
    role = r;
    kind = k;
    soloAnim = null;
    t = 0;
    hold = 0;
    sync();
    realPlay?.(r, k);
  };
  const mk = (label: string, data: Record<string, string>, fn: () => void) => {
    const b = document.createElement("button");
    b.textContent = label;
    Object.assign(b.dataset, data);
    b.onclick = fn;
    bar.appendChild(b);
    btns.push(b);
  };
  for (const r of ROLES)
    mk(names[r], { role: r }, () => {
      if (soloAnim !== null) {
        role = r;
        t = 0;
        sync();
      } else start(r, kind);
    });
  for (const k of ["move", "take"] as Kind[]) mk(k === "move" ? "Move" : "Take", { kind: k }, () => start(role, k));
  // a piece's whole range of movement, one animation at a time, looped
  for (const [label, anim] of [
    ["Idle", "idle"],
    ["Walk", "walk"],
    ["Attack / cast", "act"],
    ["Hit", "hit"],
    ["Die", "die"],
    ["Win", "win"],
  ] as const)
    mk(label, { anim }, () => {
      soloAnim = anim;
      t = 0;
      sync();
    });
  mk("Loop all", { loop: "" }, () => {
    loop = !loop;
    sync();
  });
  const cap = document.createElement("div");
  cap.className = "label";
  bar.appendChild(cap);

  const stages: { title: string; el: HTMLCanvasElement; draw: (fr: ReturnType<typeof frame>, tm: number) => void; native?: number }[] = [];
  const realCell = document.createElement("div");
  realCell.className = "cell real";
  const realLabel = document.createElement("div");
  realLabel.className = "tag";
  realLabel.textContent = "Original";
  const realHost = document.createElement("div");
  realHost.className = "realhost";
  realCell.append(realHost, realLabel);
  grid.appendChild(realCell);
  void realStage(realHost).then((play) => {
    realPlay = play;
    play(role, kind);
  });
  for (const era of [8, 16] as const) {
    const st = new PixelStage(era, KIT);
    stages.push({ title: `Retro-${era}`, el: st.canvas, native: st.canvas.width, draw: (fr, tm) => st.render(fr, role, tm) });
  }
  for (const [era, title] of [
    ["ps1", "Retro-32"],
    ["n64", "Retro-64"],
    ["ps2", "Retro-128"],
  ] as const) {
    const st = new Stage3d(era, KIT);
    stages.push({ title, el: st.canvas, draw: (fr, tm) => st.render(fr, role, tm) });
  }
  for (const s of stages) {
    const cell = document.createElement("div");
    cell.className = "cell";
    const label = document.createElement("div");
    label.className = "tag";
    label.textContent = s.title;
    cell.append(s.el, label);
    grid.appendChild(cell);
  }
  const fit = () => {
    for (const s of stages) {
      if (!s.native) continue;
      const k = Math.max(1, Math.floor((s.el.parentElement?.clientWidth ?? 500) / s.native));
      s.el.style.width = `${s.native * k}px`;
    }
  };
  fit();
  addEventListener("resize", fit);

  const order: [Role, Kind][] = (["k", "q", "b", "n", "r", "p"] as Role[]).flatMap((r) => (["move", "take"] as Kind[]).map((k) => [r, k] as [Role, Kind]));
  let prev = 0;
  let visible = true;
  new IntersectionObserver((e) => (visible = e[0].isIntersecting)).observe(sec);
  const soloOf = (): Anim => (soloAnim === "act" ? (role === "p" || role === "n" ? "attack" : "cast") : (soloAnim as Anim));
  const draw = () => {
    const a = action(role, kind);
    const fr = soloAnim ? solo(role, soloOf(), t) : frame(a, Math.min(t, a.dur));
    cap.textContent = soloAnim ? `${names[role]}: ${soloOf()}` : a.label;
    for (const s of stages) s.draw(fr, t);
  };
  const tick = (ms: number) => {
    requestAnimationFrame(tick);
    const dt = prev ? Math.min(0.1, (ms - prev) / 1000) : 0;
    prev = ms;
    if (!visible || document.hidden || paused) return;
    const a = action(role, kind);
    if (soloAnim) t += dt;
    else if (t < a.dur) t += dt;
    else {
      hold += dt;
      if (hold > 0.9) {
        if (loop) {
          const i = order.findIndex(([r, k]) => r === role && k === kind);
          const [r, k] = order[(i + 1) % order.length];
          start(r, k);
        } else start(role, kind);
      }
    }
    draw();
  };
  sync();
  requestAnimationFrame(tick);
  (window as unknown as { retro: unknown }).retro = {
    sheet: (era: 8 | 16, r: Role, side: "w" | "b") => new PixelStage(era, KIT).sheet(r, side).toDataURL(),
    solo: (r: Role, an: Anim, tm: number) => {
      paused = true;
      role = r;
      soloAnim = an;
      t = tm;
      draw();
      return stages.map((s) => s.el.toDataURL("image/png"));
    },
    seek: (r: Role, k: Kind, tm: number) => {
      paused = true;
      role = r;
      kind = k;
      t = tm;
      draw();
      return stages.map((s) => s.el.toDataURL("image/png"));
    },
  };
}

const root = document.getElementById("eras")!;
const nav = document.createElement("nav");
nav.innerHTML =
  Object.values(KITS)
    .map((k) => `<a href="?tribe=${k.tribeId}" style="color:#9ec1ff;margin-right:14px">${k.name}</a>`)
    .join("") + `<a href="sheets.html?tribe=${KIT.tribeId}" style="color:#9ec1ff">Sprite sheets</a>`;
root.appendChild(nav);
for (const s of SECTIONS) {
  const sec = document.createElement("section");
  const h = document.createElement("h2");
  h.textContent = s.title;
  const p = document.createElement("p");
  p.textContent = s.blurb;
  const wrap = document.createElement("div");
  wrap.className = "wrap";
  sec.append(h, p, wrap);
  root.appendChild(sec);
  s.mount(wrap);
}
actionsSection(root);

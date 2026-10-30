// The Collection: a wall in a bedroom with a shelf for each kind of item (the
// room is packages/legions/src/collection.ts). Every item that can be won is on
// it, locked ones grayed with what unlocks them; the modes float by the window. Tap an
// item for its card: what it is, and leading the tribe, using the court,
// wearing the finish or color, or turning the mode on.
import { ERAS, eraByItem } from "../eras";
import { useEffect, useMemo, useRef, useState } from "react";
import { CollectionScene, type ShelfItem, type ShelfRow } from "@outofbook/legions/collection";
import { COURTS } from "@outofbook/legions/courts";
import { COLORS, FINISHES } from "@outofbook/legions/looks";
import { TRIBES } from "@outofbook/legions/tribes";
import type { Screen } from "../App";
import { LEVEL_UNLOCKS, owns, update, useProfile, type ItemId, type Profile } from "../profile";
import { Wallet } from "../components/Wallet";
import { PRODUCTS } from "../economy";
import { ArrowLeft, Lock, ShoppingCart, Trophy, X } from "lucide-react";

const ABOUT: Record<string, string> = {
  "tribe:staunton": "A classic wooden set. Pieces slide, the knight hops, and a capture knocks the other piece flat.",
  "tribe:stormcourt": "A king who rules by magic, thunder bishops, stone rooks and a queen who opens a pit of fire.",
  "tribe:thornwood": "An ancient forest: root-walking priests, treant rooks, a flytrap queen and the Elder Oak.",
  "tribe:epoch-drifters": "Heroes out of a 16-bit RPG: a sword-swinging hero, a fire-breathing dragon, a cleric, a stone guardian, a princess and their king.",
  "tribe:restless": "A graveyard that never rests: skeletons and zombies, gravestone rooks that pull their prey under, witches on brooms, werewolves, a vampire lord and his bride.",
  "mode:retro": "Your tribes drawn as a 16-bit game would, 3D ones included. Comes with the Epoch Plains (2D) court. Also in Settings.",
  ...Object.fromEntries(ERAS.map((e) => [e.item, `${e.about} Turn it on in Settings, or here.`])),
  "mode:noir": "Your tribes as a black-and-white film: hard light and grain. Comes with the Back Alley court. Also in Settings.",
  "mode:sketch": "Your tribes drawn in pencil on paper, lines and hatching. Comes with the Sketchbook Desk court. Also in Settings.",
  "finish:original": "Your tribe as it was made.",
  "finish:gold": "Your tribe cast in gold: bright gold for the light side, old gold for the dark.",
  "finish:crystal": "Your tribe in clear crystal.",
  "finish:stone": "Your tribe carved in stone, like statues come to life.",
  "finish:neon": "Your tribe dark, outlined in glowing neon.",
  "finish:chocolate": "Your tribe in milk and dark chocolate.",
  "color:original": "Your tribe's own colors.",
  "outfit:80s": "Big hair, neon and shades for whichever tribe you lead. Being made.",
};
const KIND_ABOUT: Record<string, string> = {
  color: "Your tribe in this color (a light and a dark shade), with any finish.",
};

/** How an item is won, for locked ones. */
function howToGet(id: ItemId) {
  const level = Object.entries(LEVEL_UNLOCKS).find(([, items]) => items.includes(id))?.[0];
  if (level) return `Reach level ${level}`;
  if (id === "tribe:stormcourt" || id === "court:stormcourt") return "Beat the Storm King in the campaign";
  if (id === "tribe:thornwood" || id === "court:thornwood") return "Beat the Elder Oak in the campaign";
  if (id === "tribe:epoch-drifters" || id === "court:epoch-drifters") return "Beat the Princess in the campaign";
  if (id === "tribe:restless" || id === "court:wake") return "Beat the Lord of the Wake in the campaign";
  const skin = COURTS.find((c) => `court:${c.id}` === id)?.skin;
  if (skin) return `Comes with the ${skin === "retro" ? "Retro" : skin[0].toUpperCase() + skin.slice(1)} skin`;
  const era = eraByItem(id);
  if (era) return era.how;
  if (/^(finish|color):|^mode:(noir|sketch)$/.test(id)) return "Buy in the Store";
  if (id === "mode:retro") return "Finish the puzzle trek";
  return "Coming soon";
}

/** How an item is had, for ordering a shelf: bought first, then won in the campaign, then by level, then the starters. */
function source(id: ItemId) {
  const how = howToGet(id);
  return how.startsWith("Buy") || how.startsWith("Comes") ? 0 : how.startsWith("Beat") ? 1 : how.startsWith("Reach") ? 2 : 3;
}

/** Every item that can be won, by shelf, and the modes. */
function shelves(p: Profile): { rows: ShelfRow[]; modes: ShelfItem[] } {
  const item = (id: ItemId, name: string, on: boolean): ShelfItem => {
    const locked = !owns(p, id) && !id.endsWith(":original");
    return { id, name, on, locked, note: locked ? howToGet(id) : undefined };
  };
  return {
    rows: [
      { title: "Tribes", kind: "figures", items: Object.values(TRIBES).map((t) => item(`tribe:${t.id}`, t.name, p.equipped.tribe === t.id)) },
      { title: "Courts", kind: "pictures", items: COURTS.map((c) => item(`court:${c.id}`, c.name, p.equipped.court === c.id)).sort((a, b) => source(a.id as ItemId) - source(b.id as ItemId)) },
      { title: "Finishes", kind: "figures", items: [{ id: "original", name: "Original" }, ...FINISHES].map((f) => item(`finish:${f.id}`, f.name, p.equipped.finish === f.id)) },
      { title: "Colors", kind: "figures", items: [{ id: "original", name: "Original" }, ...COLORS].map((c) => item(`color:${c.id}`, c.name, p.equipped.color === c.id)) },
      // Outfits fit every tribe; the first is a placeholder until it is made.
      { title: "Outfits", kind: "figures", items: [item("outfit:80s", "80s", false)] },
    ],
    modes: [
      ...ERAS.map((e) => item(e.item, e.name, p.era === String(e.era))),
      item("mode:noir", "Noir", p.mode === "noir"),
      item("mode:retro", "Retro mode", p.retro),
      item("mode:sketch", "Sketch", p.mode === "sketch"),
    ],
  };
}

export function Collection({ go }: { go: (s: Screen) => void }) {
  const p = useProfile();
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<CollectionScene | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const { rows, modes } = useMemo(() => shelves(p), [p]);
  const all = [...rows.flatMap((r) => r.items), ...modes];
  const it = all.find((i) => i.id === sel);

  useEffect(() => {
    const s = new CollectionScene(host.current!, setSel);
    scene.current = s;
    if (import.meta.env.DEV) (window as unknown as { collection?: CollectionScene }).collection = s;
    return () => {
      s.dispose();
      scene.current = null;
    };
  }, []);
  useEffect(() => scene.current?.setRows(rows, modes), [rows, modes]);
  useEffect(() => scene.current?.select(sel), [sel]);

  const use = (id: string) => {
    const [kind, name] = id.split(":");
    if (kind === "tribe") update((q) => ({ ...q, equipped: { ...q.equipped, tribe: name } }));
    else if (kind === "court" || kind === "finish" || kind === "color") update((q) => ({ ...q, equipped: { ...q.equipped, [kind]: name } }));
    else if (eraByItem(id)) update((q) => ({ ...q, era: q.era === String(eraByItem(id)!.era) ? "" : String(eraByItem(id)!.era) }));
    else if (name === "retro") update((q) => ({ ...q, retro: !q.retro }));
    else update((q) => ({ ...q, mode: q.mode === name ? "" : name }));
  };
  const kind = it?.id.split(":")[0];
  const court = kind === "court" ? COURTS.find((c) => `court:${c.id}` === it!.id) : undefined;
  const owned = all.filter((i) => !i.locked).length;

  return (
    <div className="screen collection" data-testid="collection">
      <div className="collection-stage" ref={host} />
      <div className="topbar">
        <button className="btn dark round" onClick={() => go({ name: "home" })} aria-label="Back">
          <ArrowLeft size={22} />
        </button>
        <h2>Collection</h2>
        <div className="spacer" />
        <button className="btn dark small trophy-btn" onClick={() => go({ name: "trophies" })}>
          <Trophy size={16} /> Trophies
        </button>
        <span className="collection-count">
          {owned} of {all.length} won
        </span>
        <Wallet />
      </div>
      {it ? (
        <div className="collection-card">
          <button className="btn dark round small close" onClick={() => setSel(null)} aria-label="Close">
            <X size={18} />
          </button>
          <h3>{it.name}</h3>
          <div className="muted">{ABOUT[it.id] ?? KIND_ABOUT[kind!] ?? (court?.tribe ? `Home of ${TRIBES[court.tribe]?.name.replace(/^The /, "the ")}.` : "A board for any tribe.")}</div>
          {it.locked && PRODUCTS.some((x) => x.id === it.id) ? (
            <button className="btn shop small" onClick={() => go({ name: "store" })}>
              <ShoppingCart size={15} /> Buy in the Store
            </button>
          ) : it.locked ? (
            <button className="btn dark small" disabled>
              <Lock size={15} /> {it.note}
            </button>
          ) : (
            <button className={`btn small ${it.on ? "gold" : ""}`} disabled={it.on && kind !== "mode"} onClick={() => use(it.id)}>
              {kind === "tribe"
                ? it.on
                  ? "Leading"
                  : "Lead this tribe"
                : kind === "court"
                  ? it.on
                    ? "In use"
                    : "Use this court"
                  : kind === "finish" || kind === "color"
                    ? it.on
                      ? "Wearing"
                      : "Wear it"
                    : it.on
                      ? "On: turn off"
                      : "Off: turn on"}
            </button>
          )}
        </div>
      ) : (
        <div className="collection-hint muted small">Drag to look along the shelves, pinch or scroll to zoom, tap an item.</div>
      )}
    </div>
  );
}

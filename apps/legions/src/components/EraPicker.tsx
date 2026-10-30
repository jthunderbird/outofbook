// Chooses the console era the Stormcourt is drawn in (eras.ts): its own look, or one of
// the five the player has won. Locked ones show what unlocks them.
import { Lock } from "lucide-react";
import { ERAS } from "../eras";
import { owns, update, useProfile } from "../profile";

export function EraPicker() {
  const p = useProfile();
  return (
    <div>
      <div style={{ marginBottom: 4 }}>Stormcourt era</div>
      <div className="muted" style={{ fontSize: 13, maxWidth: 360, marginBottom: 8 }}>
        The Stormcourt drawn as a game of another age would, with moves and kills to match. Other tribes keep their own look until they have eras too.
      </div>
      <div className="choices">
        <button className={p.era === "" ? "on" : ""} onClick={() => update((q) => ({ ...q, era: "" }))}>
          Own look
        </button>
        {ERAS.map((e) => {
          const have = owns(p, e.item);
          return (
            <button key={e.era} className={p.era === String(e.era) ? "on" : ""} disabled={!have} title={have ? e.about : e.how} onClick={() => update((q) => ({ ...q, era: String(e.era) }))}>
              {!have && <Lock size={14} />} {e.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}

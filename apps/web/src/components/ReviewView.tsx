// The Review tab: the logged-in user's latest 50 Lichess games, loaded each time
// the tab opens (newest first, every speed, rated and casual, finished only),
// independently of "Load games". A switch shows the imported games instead, as
// the old Games tab did. A row opens the game review.
import { useEffect, useMemo, useState } from "react";
import { ExternalLink, Loader2 } from "lucide-react";
import { plyLabel } from "@outofbook/core/chess";
import { importLichess } from "@outofbook/core/import";
import { buildRepertoire } from "@outofbook/core/repertoire";
import type { GameSummary, RawGame, RepertoireModel, Side } from "@outofbook/core/types";
import { SideIcon } from "./bits";
import { LichessIcon } from "./LichessIcon";
import { Alert, Badge, Button, Card, CardHeader, Seg } from "./ui";

export const LATEST_COUNT = 50;

type Source = "latest" | "imported";
// Kept while the app is open, so coming back from a game review shows the same list.
let lastSource: Source = "latest";

export function ReviewView({
  games,
  model,
  colors,
  token,
  username,
  onLogin,
  onOpenImported,
  onOpenLatest,
}: {
  games: RawGame[];
  model: RepertoireModel | null;
  colors: Side[];
  token: string | null;
  username: string;
  onLogin: () => void;
  onOpenImported: (id: string) => void;
  onOpenLatest: (g: RawGame) => void;
}) {
  const [source, setSourceState] = useState<Source>(lastSource);
  const setSource = (s: Source) => setSourceState((lastSource = s));
  return (
    <div className="flex flex-col gap-[var(--gap)]">
      <Seg
        value={source}
        onChange={setSource}
        options={[
          ["latest", "Latest on Lichess"],
          ["imported", `Imported games${games.length ? ` (${games.length})` : ""}`],
        ]}
      />
      {source === "latest" ? (
        <Latest model={model} token={token} username={username} onLogin={onLogin} onOpen={onOpenLatest} />
      ) : model && games.length ? (
        <GameTable
          title="Imported games"
          sub="Your loaded games · click a game to review it against your repertoire"
          rows={games.filter((g) => colors.includes(g.userColor)).slice(0, 500)}
          summaryOf={(g) => model.games[g.id]}
          onOpen={(g) => onOpenImported(g.id)}
        />
      ) : (
        <Card>
          <div className="text-sm text-muted">No games loaded yet. Use "Load games" to import your games and build your repertoire.</div>
        </Card>
      )}
    </div>
  );
}

/** The latest games, fetched from Lichess every time this view opens. */
function Latest({ model, token, username, onLogin, onOpen }: { model: RepertoireModel | null; token: string | null; username: string; onLogin: () => void; onOpen: (g: RawGame) => void }) {
  const [state, setState] = useState<{ games: RawGame[] } | { error: string } | null>(null);
  useEffect(() => {
    if (!token || !username) return;
    const ac = new AbortController();
    const got: RawGame[] = [];
    setState(null);
    importLichess({ site: "lichess", username, max: LATEST_COUNT, speeds: [], rated: "all" }, token, (batch) => got.push(...batch), ac.signal)
      .then(() => setState({ games: got.sort((a, b) => b.date - a.date) }))
      .catch((e) => !ac.signal.aborted && setState({ error: e instanceof Error ? e.message : String(e) }));
    return () => ac.abort();
  }, [token, username]);
  // Opening and book exit for games outside the loaded set: built from the game alone, as the review page does.
  const summaries = useMemo(() => {
    if (!state || !("games" in state)) return {};
    const extra = state.games.filter((g) => !model?.games[g.id]);
    const own = extra.length ? buildRepertoire(extra, { pliesAfterBook: 10, treeMaxPly: 30 }).games : {};
    return { ...own, ...(model?.games ?? {}) };
  }, [state, model]);

  if (!token)
    return (
      <Card data-testid="review-login">
        <CardHeader title="Your latest games" sub="Review any of your recent Lichess games with the engine and the AI Master." />
        <Button variant="primary" onClick={onLogin}>
          <LichessIcon size={14} /> Log in with Lichess to see your latest games
        </Button>
      </Card>
    );
  if (!state || !username)
    return (
      <Card data-testid="review-loading">
        <div className="flex items-center gap-2 text-sm text-muted">
          <Loader2 size={16} className="animate-spin" /> Loading your latest {LATEST_COUNT} games from Lichess…
        </div>
      </Card>
    );
  if ("error" in state) return <Alert tone="bad">Could not load your games from Lichess: {state.error}</Alert>;
  return (
    <GameTable
      title="Your latest games on Lichess"
      sub={`${state.games.length} most recent finished games, newest first · click a game to review it`}
      rows={state.games}
      summaryOf={(g) => summaries[g.id]}
      onOpen={onOpen}
      testid="review-latest"
    />
  );
}

function GameTable({
  title,
  sub,
  rows,
  summaryOf,
  onOpen,
  testid,
}: {
  title: string;
  sub: string;
  rows: RawGame[];
  summaryOf: (g: RawGame) => GameSummary | undefined;
  onOpen: (g: RawGame) => void;
  testid?: string;
}) {
  return (
    <Card data-testid={testid}>
      <CardHeader title={title} sub={sub} />
      {!rows.length ? (
        <div className="text-sm text-muted">No finished games found.</div>
      ) : (
        <div className="-mx-1 overflow-x-auto">
          <table className="ui-table">
            <thead>
              <tr>
                <th>Result</th>
                <th>Date</th>
                <th>Opponent</th>
                <th>Speed</th>
                <th>Opening</th>
                <th title="Your accuracy, for games analyzed on Lichess">Accuracy</th>
                <th>Book left</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((g) => {
                const s = summaryOf(g);
                const opp = g.userColor === "w" ? g.black : g.white;
                const oppRating = g.userColor === "w" ? g.blackRating : g.whiteRating;
                const acc = g.accuracy?.[g.userColor];
                return (
                  <tr key={g.id} className="cursor-pointer" onClick={() => onOpen(g)} data-testid="review-row">
                    <td>{outcome(g)}</td>
                    <td className="num text-muted">{new Date(g.date).toISOString().slice(0, 10)}</td>
                    <td>
                      <span className="flex items-center gap-2">
                        <SideIcon c={g.userColor} /> {opp}
                        {oppRating ? <span className="num text-xs text-muted">{oppRating}</span> : null}
                      </span>
                    </td>
                    <td className="text-muted capitalize">{g.speed}</td>
                    <td className="max-w-64 truncate">{s?.opening}</td>
                    <td className="num">{acc !== undefined ? `${acc}%` : <span className="text-muted">—</span>}</td>
                    <td className="text-xs">
                      {!s || s.deviation.by === "none" ? (
                        <span className="text-muted">—</span>
                      ) : (
                        <>
                          <Badge tone={s.deviation.by === "user" ? "bad" : s.deviation.by === "opponent" ? "warn" : "accent"}>
                            {s.deviation.by === "user" ? "you" : s.deviation.by === "opponent" ? "opponent" : "line ended"}
                          </Badge>{" "}
                          <span className="num">{plyLabel(s.deviation.ply, s.deviation.san ?? "")}</span>
                        </>
                      )}
                    </td>
                    <td>
                      <a href={g.url} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="text-muted hover:text-fg" title={`Open on ${g.site}`}>
                        {g.site === "lichess" ? <LichessIcon size={15} /> : <ExternalLink size={14} />}
                      </a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

function outcome(g: RawGame) {
  const won = (g.result === "1-0" && g.userColor === "w") || (g.result === "0-1" && g.userColor === "b");
  const lost = (g.result === "0-1" && g.userColor === "w") || (g.result === "1-0" && g.userColor === "b");
  return won ? <Badge tone="good">Win</Badge> : lost ? <Badge tone="bad">Loss</Badge> : g.result === "*" ? <Badge>?</Badge> : <Badge>Draw</Badge>;
}

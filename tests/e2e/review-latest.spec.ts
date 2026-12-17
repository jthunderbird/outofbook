// The Review tab against a fake Lichess, with the API's fake Claude (DEV_AUTH=1
// CLAUDE_FAKE=1 docker compose up -d api): no live Lichess, no API credits.
import { expect, test, type Page } from "@playwright/test";
import { nav, pageErrors } from "./helpers";

const game = (id: string, createdAt: number, moves: string, extra: object = {}) => ({
  id,
  rated: true,
  variant: "standard",
  speed: "blitz",
  status: "mate",
  createdAt,
  winner: "white",
  moves,
  players: {
    white: { user: { name: "tester" }, rating: 1520, analysis: { inaccuracy: 0, mistake: 0, blunder: 0, acpl: 20, accuracy: 87 } },
    black: { user: { name: "rival" }, rating: 1480, analysis: { inaccuracy: 1, mistake: 0, blunder: 1, acpl: 90, accuracy: 61 } },
  },
  ...extra,
});
const DAY = 86_400_000;
const NOW = Date.UTC(2026, 11, 16);
const GAMES = [
  // Lichess sends newest first; the view sorts anyway.
  game("g3", NOW, "e4 e5 Bc4 Nc6 Qh5 Nf6 Qxf7#"),
  game("g2", NOW - DAY, "d4 d5 c4 e6", { status: "resign", winner: "black", players: { white: { user: { name: "tester" }, rating: 1510 }, black: { user: { name: "other" }, rating: 1600 } } }),
  game("g1", NOW - 2 * DAY, "e4 c5 Nf3 d6", { speed: "bullet", rated: false }),
];

async function fakeLichess(page: Page) {
  const exports: string[] = [];
  await page.addInitScript(() => {
    localStorage.setItem("lichessToken", "fake-token");
    localStorage.setItem("devUser", "e2e-review");
  });
  await page.route("https://lichess.org/**", async (r) => {
    const url = new URL(r.request().url());
    const p = url.pathname;
    if (p === "/api/token/test") return r.fulfill({ json: { "fake-token": { scopes: "board:play preference:read", userId: "tester" } } });
    if (p === "/api/account") return r.fulfill({ json: { id: "tester", username: "tester", perfs: { blitz: { rating: 1520, games: 50 } } } });
    if (p === "/api/games/user/tester") {
      exports.push(url.search);
      return r.fulfill({ contentType: "application/x-ndjson", body: GAMES.map((g) => JSON.stringify(g) + "\n").join("") });
    }
    if (p.startsWith("/api/cloud-eval")) return r.fulfill({ status: 404, json: {} });
    return r.fulfill({ json: {} });
  });
  return exports;
}

test("Review: the latest Lichess games load on opening the tab; a game opens with the AI Master", async ({ page }) => {
  test.setTimeout(180_000);
  const errors = pageErrors(page);
  const exports = await fakeLichess(page);
  await page.goto("/");
  // The fake Claude needs a key on the profile.
  const saved = await page.evaluate(
    async (key) => (await fetch("/api/claude-key", { method: "PUT", headers: { "Content-Type": "application/json", "X-Dev-User": "e2e-review" }, body: JSON.stringify({ key }) })).status,
    "sk-ant-api03-" + "r".repeat(30) + "REVW",
  );
  expect(saved).toBe(200);
  await page.reload();
  await nav(page, "games");
  const list = page.getByTestId("review-latest");
  await expect(list).toBeVisible({ timeout: 30_000 });
  const rows = list.getByTestId("review-row");
  await expect(rows).toHaveCount(3);
  // Newest first, with the opponent's rating, the speed, the opening and the Lichess accuracy.
  await expect(rows.nth(0)).toContainText("Win");
  await expect(rows.nth(0)).toContainText("rival");
  await expect(rows.nth(0)).toContainText("1480");
  await expect(rows.nth(0)).toContainText("87%");
  await expect(rows.nth(1)).toContainText("Loss");
  await expect(rows.nth(2)).toContainText("bullet");
  await expect(rows.nth(2)).toContainText("Sicilian");
  // The last 50 finished games of every speed, with accuracy.
  const q = new URLSearchParams(exports.find((e) => e.includes("accuracy")));
  expect(q.get("max")).toBe("50");
  expect(q.get("accuracy")).toBe("true");
  expect(q.get("ongoing")).toBe("false");
  expect(q.get("perfType")).toBeNull();

  // The imported games are one switch away.
  await page.getByRole("radio", { name: /Imported games/ }).click();
  await expect(page.getByText("No games loaded yet")).toBeVisible();
  await page.getByRole("radio", { name: "Latest on Lichess" }).click();

  // A game opens in the review, with the AI Master.
  await page.getByTestId("review-latest").getByTestId("review-row").first().click();
  await expect(page.getByTestId("review-board")).toBeVisible();
  const coachMe = page.getByTestId("coach-me");
  await expect(coachMe).toBeEnabled({ timeout: 150_000 });
  await coachMe.click();
  await expect(page.getByTestId("coach-note").first()).toContainText("[fake review] Coach me on this game");
  expect(errors).toEqual([]);
});

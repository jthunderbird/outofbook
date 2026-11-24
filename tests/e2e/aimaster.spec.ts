// AI mode against the fake Claude: needs the dev API with DEV_AUTH=1 and CLAUDE_FAKE=1
// (CLAUDE_FAKE=1 DEV_AUTH=1 docker compose up -d api), so no API credits are spent.
import { expect, test } from "@playwright/test";
import { move, nav, pageErrors } from "./helpers";

const FAKE_KEY = "sk-ant-api03-" + "e2e".repeat(12) + "TEST";

test("AI Master: the key on the profile, a blunder stops the game, the coach explains and answers", async ({ page }) => {
  const errors = pageErrors(page);
  await page.goto("/");
  await page.evaluate(() => localStorage.setItem("devUser", `e2e-ai-${Date.now()}`));
  await page.reload();

  // The key is saved on the profile, write-only.
  await page.getByRole("button", { name: "Settings", exact: true }).first().click();
  const keys = page.getByTestId("claude-key-section");
  await keys.getByTestId("claude-key-input").fill(FAKE_KEY);
  await keys.getByRole("button", { name: "Save key" }).click();
  await expect(keys).toContainText("Key saved: sk-ant-…TEST");
  await page.getByRole("button", { name: "Cancel" }).click();

  await nav(page, "play");
  await page.getByRole("radio", { name: "White", exact: true }).click();
  await page.getByRole("radio", { name: "Stockfish" }).click();
  const ai = page.getByRole("switch", { name: /^AI mode/ });
  await expect(ai).toBeEnabled();
  if (!(await ai.isChecked())) await ai.click();
  await page.getByRole("button", { name: /Start game/ }).click();
  await expect(page.getByTestId("coach-panel")).toBeVisible();
  await expect(page.getByTestId("bot-controls")).toContainText("vs AI Master");

  await move(page, "e2", "e4");
  await expect(page.getByTestId("bot-move")).toBeVisible({ timeout: 60_000 });
  // Bishop to a6 hangs it: a blunder, so the game stops and the AI Master explains.
  await move(page, "f1", "a6");
  const pause = page.getByTestId("pause-prompt");
  await expect(pause).toBeVisible({ timeout: 60_000 });
  await expect(page.getByTestId("coach-pause")).toContainText("[fake coach] Mistake trigger", { timeout: 30_000 });
  await expect(page.getByTestId("coach-note").first()).toContainText("2. Ba6");

  // Play on, then ask a question.
  await pause.getByRole("button", { name: /Play on/ }).click();
  await page.getByTestId("coach-input").fill("Why was that bad?");
  await page.getByTestId("coach-input").press("Enter");
  await expect(page.getByTestId("coach-note").nth(1)).toContainText("[fake coach] The player asks: Why was that bad?");

  // A report goes to the server.
  await page.getByTestId("coach-note").nth(1).getByRole("button", { name: "Report" }).click();
  await expect(page.getByTestId("coach-note").nth(1)).toContainText("Reported");
  expect(errors).toEqual([]);
});

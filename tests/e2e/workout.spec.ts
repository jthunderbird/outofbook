// Workout mode with a synthetic voice as the microphone: E2E_VOICE_WAV is a 16 kHz
// mono WAV that says, after 8 s of silence and 9 s apart, "e four", "knight f
// three", "take back" (made with espeak-ng; see README, end-to-end tests).
// Skipped without it.
import { existsSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { nav, pageErrors } from "./helpers";

const wav = process.env.E2E_VOICE_WAV;
test.skip(!wav || !existsSync(wav), "set E2E_VOICE_WAV to a recorded phrase file");
test.use({
  launchOptions: {
    executablePath: process.env.E2E_CHROMIUM,
    args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-audio-capture=${wav}`, "--autoplay-policy=no-user-gesture-required"],
  },
});

test("Workout mode: spoken moves are played, the bot's replies follow, and take back works", async ({ page }) => {
  test.setTimeout(120_000);
  const errors = pageErrors(page);
  await page.goto("/");
  await nav(page, "play");
  await page.getByRole("radio", { name: "White", exact: true }).click();
  await page.getByRole("radio", { name: "Stockfish" }).click();
  const w = page.getByRole("switch", { name: /^Workout mode/ });
  if (!(await w.isChecked())) await w.click();
  await page.getByRole("button", { name: /Start game/ }).click();
  const bar = page.getByTestId("workout-bar");
  await expect(bar).toBeVisible();
  // "e four" at about 8 s, then the bot replies.
  await expect(page.getByTestId("my-move")).toContainText("1. e4", { timeout: 40_000 });
  await expect(page.getByTestId("bot-move")).toBeVisible({ timeout: 30_000 });
  // "knight f three" at about 18 s.
  await expect(page.getByTestId("my-move")).toContainText("2. Nf3", { timeout: 30_000 });
  // "take back" at about 28 s: back to before Nf3.
  await expect(bar).toContainText("takeback", { timeout: 30_000 });
  await expect(page.getByTestId("my-move")).toContainText("1. e4");
  expect(errors).toEqual([]);
});

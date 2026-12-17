import { afterEach, describe, expect, it, vi } from "vitest";
import { importLichess } from "../src/import";
import type { RawGame } from "../src/types";

afterEach(() => vi.unstubAllGlobals());

describe("importLichess", () => {
  it("asks for finished games with accuracy, and keeps ratings and accuracy", async () => {
    const line = {
      id: "abc",
      variant: "standard",
      speed: "blitz",
      rated: true,
      status: "mate",
      winner: "black",
      createdAt: 1,
      moves: "f3 e5 g4 Qh4#",
      players: { white: { user: { name: "Me" }, rating: 1500, analysis: { accuracy: 40 } }, black: { user: { name: "you" }, rating: 1600, analysis: { accuracy: 99 } } },
    };
    let asked = "";
    vi.stubGlobal("fetch", async (url: string) => {
      asked = url;
      return new Response(JSON.stringify(line) + "\n");
    });
    const got: RawGame[] = [];
    await importLichess({ site: "lichess", username: "me", max: 50, speeds: [], rated: "all" }, "tok", (b) => got.push(...b));
    const q = new URL(asked).searchParams;
    expect([q.get("max"), q.get("accuracy"), q.get("ongoing"), q.get("perfType"), q.get("rated")]).toEqual(["50", "true", "false", null, null]);
    expect(got).toEqual([expect.objectContaining({ id: "li:abc", userColor: "w", result: "0-1", whiteRating: 1500, blackRating: 1600, accuracy: { w: 40, b: 99 }, sans: ["f3", "e5", "g4", "Qh4#"] })]);
  });
  it("leaves accuracy out for games not analyzed on Lichess", async () => {
    vi.stubGlobal(
      "fetch",
      async () =>
        new Response(
          JSON.stringify({
            id: "x",
            variant: "standard",
            speed: "rapid",
            rated: false,
            status: "draw",
            createdAt: 1,
            moves: "e4",
            players: { white: { user: { name: "me" } }, black: { aiLevel: 3 } },
          }) + "\n",
        ),
    );
    const got: RawGame[] = [];
    await importLichess({ site: "lichess", username: "me", max: 50, speeds: [], rated: "all" }, null, (b) => got.push(...b));
    expect(got[0].accuracy).toBeUndefined();
    expect(got[0].black).toBe("AI");
  });
});

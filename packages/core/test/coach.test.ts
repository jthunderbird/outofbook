import { describe, expect, it } from "vitest";
import { coachProfileText, isCoachTrigger, isCritical, mistakeTurnText, movesText, questionTurnText, reviewGameText, reviewQuestionText } from "../src/coach";
import type { PosEval } from "../src/types";

const ev = (...lines: [number, string[]][]): PosEval => ({ lines: lines.map(([cp, pv]) => ({ cp, pv })), depth: 14, source: "engine" });

describe("coach triggers", () => {
  it("speaks only after a mistake or a blunder", () => {
    expect(["mistake", "blunder"].every((v) => isCoachTrigger(v as never))).toBe(true);
    expect(["inaccuracy", "okay", "best", "excellent", "perfect", "splendid", "forced", undefined].some((v) => isCoachTrigger(v as never))).toBe(false);
  });
  it("marks a critical moment when the best move is far ahead of the second", () => {
    expect(isCritical(ev([300, ["e2e4"]], [0, ["d2d4"]]), "w")).toBe(true);
    expect(isCritical(ev([30, ["e2e4"]], [20, ["d2d4"]]), "w")).toBe(false);
    // From Black's side the sign flips: -300 is Black's best.
    expect(isCritical(ev([-300, ["e7e5"]], [0, ["d7d5"]]), "b")).toBe(true);
    expect(isCritical(ev([30, ["e2e4"]]), "w")).toBe(false);
  });
});

describe("coach turns", () => {
  const history = ["e2e4", "e7e5", "g1f3", "b8c6", "f1c4", "g8f6", "f3g5", "d7d5", "e4d5", "f6d5"];
  it("numbers the moves", () => expect(movesText(history.slice(0, 3))).toBe("1. e4 e5 2. Nf3"));

  it("gives the coach the facts of a mistake", () => {
    // Black played 5...Nxd5 in the Two Knights (the Fried Liver is allowed): best is ...Na5.
    const fenBefore = "r1bqkb1r/ppp2ppp/2n2n2/3Pp1N1/2B5/8/PPPP1PPP/RNBQK2R b KQkq - 0 5";
    const text = mistakeTurnText({
      history,
      sinceSpoke: 6,
      fenBefore,
      san: "Nxd5",
      uci: "f6d5",
      mover: "b",
      verdict: "mistake",
      before: ev([-20, ["c6a5", "c4b5"]], [150, ["f6d5", "g5f7"]]),
      after: ev([150, ["g5f7", "e8f7"]]),
      timesPlayedBefore: 3,
      opening: "Italian Game: Two Knights Defense",
    });
    expect(text).toContain("Moves since you last spoke: Ng5 d5 exd5 Nxd5");
    expect(text).toContain("The player (Black) played Nxd5. Engine verdict: mistake.");
    expect(text).toContain("Engine best move: Na5");
    expect(text).toContain("Engine line after the move played: Nxf7 Kxf7.");
    expect(text).toContain("Critical moment");
    expect(text).toContain("in 3 of their earlier games");
  });

  it("leaves out the history line for a new move", () => {
    const text = mistakeTurnText({
      history: ["e2e4"],
      sinceSpoke: 0,
      fenBefore: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
      san: "e4",
      uci: "e2e4",
      mover: "w",
      verdict: "mistake",
      before: ev([30, ["d2d4"]]),
      after: ev([0, ["e7e5"]]),
      timesPlayedBefore: 0,
    });
    expect(text).not.toContain("earlier games");
    expect(text).not.toContain("Critical");
  });

  it("passes on a question with the moves since the coach spoke", () => {
    const text = questionTurnText("why not castle?", history.slice(0, 4), 2, "fen");
    expect(text).toBe("The player asks: why not castle?\nMoves since you last spoke: Nf3 Nc6\nFull game so far: 1. e4 e5 2. Nf3 Nc6\nCurrent position (FEN): fen");
  });

  it("opens the conversation with the profile and repertoire", () => {
    const text = coachProfileText({ color: "b", botDescription: "Maia 1500", userElo: 1600, repertoireSummary: "12 games.", startUcis: ["e2e4"] });
    expect(text).toBe(
      "Player profile\n- Plays Black in this training game against a bot: Maia 1500.\n- Rating about 1600.\n- The game started from a position after: 1. e4\n\nRepertoire (from the player's imported games):\n12 games.",
    );
  });
});

describe("game review turns", () => {
  it("marks the engine's verdicts and lists the mistakes with the best moves", () => {
    const text = reviewGameText({
      white: "me",
      black: "them",
      whiteRating: 1500,
      result: "0-1",
      userColor: "w",
      speed: "blitz",
      opening: "Italian Game",
      sans: ["e4", "e5", "Qh5", "Nc6", "Bc4", "Nf6", "Qxf7#"],
      verdicts: ["best", "best", "inaccuracy", "best", "best", "blunder", "best"],
      bests: [undefined, undefined, "Nf3", undefined, undefined, "g6", undefined],
    });
    expect(text).toContain("White: me (1500); Black: them; result 0-1; blitz.");
    expect(text).toContain("1. e4 e5 2. Qh5?! Nc6 3. Bc4 Nf6?? 4. Qxf7#");
    expect(text).toContain("- 3... Nf6 by the opponent: blunder; engine best g6");
    expect(text).not.toContain("by the player");
  });
  it("says where the player is looking", () => {
    expect(reviewQuestionText("why?", 3, ["e4", "e5", "Qh5"], "F")).toBe("The player asks (looking at the position after 2. Qh5, FEN F): why?");
    expect(reviewQuestionText("plan?", 0, [], "F")).toContain("the starting position");
  });
});

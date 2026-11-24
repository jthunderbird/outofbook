import { describe, expect, it } from "vitest";
import { finishedSentences, sanToSpeech } from "../src/speech";

describe("sanToSpeech", () => {
  it.each([
    ["e4", "E4"],
    ["Nf3", "Knight f3"],
    ["Nxe5+", "Knight takes e5, check"],
    ["exd5", "E takes d5"],
    ["Nbd2", "Knight b d2"],
    ["R1e2", "Rook 1 e2"],
    ["O-O", "Castles short"],
    ["O-O-O+", "Castles long, check"],
    ["b8=Q", "B8 promotes to queen"],
    ["axb8=N#", "A takes b8 promotes to knight, checkmate"],
    ["Qh7#", "Queen h7, checkmate"],
  ])("%s is said as %s", (san, said) => expect(sanToSpeech(san)).toBe(said));
});

describe("finishedSentences", () => {
  it("returns finished sentences and keeps the rest for later", () => {
    expect(finishedSentences("Bf4 hangs the bishop. The knight covers f4. Bb3 was")).toEqual([["Bf4 hangs the bishop.", "The knight covers f4."], " Bb3 was"]);
  });
  it("does not split at move numbers", () => {
    expect(finishedSentences("The idea was 13. Bxc6+ Nxc6 14. Qa4 and the pin wins. Next")).toEqual([["The idea was 13. Bxc6+ Nxc6 14. Qa4 and the pin wins."], " Next"]);
    expect(finishedSentences("After 12... Qxd4 you are worse. ")).toEqual([["After 12... Qxd4 you are worse."], " "]);
  });
  it("waits at the very end, which may be a move number", () => {
    expect(finishedSentences("Play 13.")).toEqual([[], "Play 13."]);
  });
});

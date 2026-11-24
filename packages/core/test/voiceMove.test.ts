import { describe, expect, it } from "vitest";
import { resolveVoice, VOICE_WORDS } from "../src/voiceMove";
import { VOICE_PROMPTS } from "./voicePrompts";

const asText = (r: ReturnType<typeof resolveVoice>) =>
  r.kind === "move"
    ? r.move.san
    : r.kind === "command"
      ? `cmd:${r.command}`
      : r.kind === "choice"
        ? `choice:${r.choice}`
        : r.kind === "ambiguous"
          ? `ambiguous:${r.options.map((o) => o.san).join(",")}`
          : `none:${r.reason}`;

describe("resolveVoice: the Workout mode test set", () => {
  for (const p of VOICE_PROMPTS) it(`"${p.say}" is ${p.expect}`, () => expect(asText(resolveVoice(p.say, p.fen))).toBe(p.expect));
});

describe("resolveVoice: other cases", () => {
  const ITALIAN = "r1bqk2r/pppp1ppp/2n2n2/2b5/2BpP3/2P2N2/PP3PPP/RNBQK2R w KQkq - 0 6";
  it("offers the choices when two moves fit", () => {
    expect(asText(resolveVoice("takes d four", ITALIAN))).toBe("ambiguous:cxd4,Nxd4,Qxd4");
  });
  it("accepts typed SAN and UCI", () => {
    expect(asText(resolveVoice("Nf3", "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"))).toBe("Nf3");
    expect(asText(resolveVoice("g1f3", "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"))).toBe("Nf3");
  });
  it("ignores fillers like 'to'", () => {
    expect(asText(resolveVoice("knight to f three", "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"))).toBe("Nf3");
  });
  it("says so when nothing legal fits", () => {
    expect(resolveVoice("knight e five", "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1").kind).toBe("none");
  });
  it("gives Vosk every grammar word once, plus [unk]", () => {
    expect(VOICE_WORDS).toContain("knight");
    expect(VOICE_WORDS).toContain("[unk]");
    expect(new Set(VOICE_WORDS).size).toBe(VOICE_WORDS.length);
  });
});

describe("resolveVoice: Lichess's mishearing substitutions", () => {
  const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
  const CASTLES = "r3k2r/pppq1ppp/2npbn2/4p3/4P3/2NPBN2/PPPQ1PPP/R3K2R w KQkq - 0 8";
  // Heard by Vosk in the synthetic-voice run of 2026-11-24.
  it('"d one f three" (g heard as d) is Nf3', () => expect(asText(resolveVoice("d one f three", START))).toBe("Nf3"));
  it('"queen the two" (e heard as the) is Qe2', () => expect(asText(resolveVoice("queen the two", CASTLES))).toBe("Qe2"));
  it('"bishop d five" (g heard as d) is Bg5', () => expect(asText(resolveVoice("bishop d five", CASTLES))).toBe("Bg5"));
  it("keeps an exact legal reading over any substitution", () => expect(asText(resolveVoice("knight c three", START))).toBe("Nc3"));
});

describe("resolveVoice: OutOfBook's commands and guesses", () => {
  const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
  it.each([
    ["coach", "cmd:coach"],
    ["why", "cmd:why"],
    ["repeat", "cmd:repeat"],
    ["play on", "cmd:next"],
    ["take back", "cmd:takeback"],
    ["start listening", "cmd:mic-on"],
    ["new game", "cmd:new-game"],
  ])("%s is %s", (said, want) => expect(asText(resolveVoice(said, START))).toBe(want));
  it("marks a move read through a mishearing as guessed", () => {
    const r = resolveVoice("d one f three", START);
    expect(r).toMatchObject({ kind: "move", guessed: true });
    expect(resolveVoice("knight f three", START)).not.toHaveProperty("guessed");
  });
});

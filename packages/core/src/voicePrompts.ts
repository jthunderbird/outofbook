// The Workout mode test set: positions and phrases said in the usual ways, with the
// move each must resolve to. Used by the unit tests (as text) and by the voice test
// page (spoken into the microphone).
export interface VoicePrompt {
  fen: string;
  say: string;
  expect: string; // SAN, or "cmd:<name>" / "choice:<name>"
}

const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
// Italian after 5.d4 exd4: captures, short castling, a bishop check.
const ITALIAN = "r1bqk2r/pppp1ppp/2n2n2/2b5/2BpP3/2P2N2/PP3PPP/RNBQK2R w KQkq - 0 6";
// Both sides developed, both castlings open for White.
const CASTLES = "r3k2r/pppq1ppp/2npbn2/4p3/4P3/2NPBN2/PPPQ1PPP/R3K2R w KQkq - 0 8";
// A pawn about to promote.
const PROMO = "8/1P4k1/8/8/8/8/6K1/8 w - - 0 1";
// Black to move, so black's pieces answer to the same words.
const BLACK = "rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2";

export const VOICE_PROMPTS: VoicePrompt[] = [
  { fen: START, say: "e four", expect: "e4" },
  { fen: START, say: "e two e four", expect: "e4" },
  { fen: START, say: "pawn d four", expect: "d4" },
  { fen: START, say: "knight f three", expect: "Nf3" },
  { fen: START, say: "g one f three", expect: "Nf3" },
  { fen: START, say: "echo four", expect: "e4" },
  { fen: START, say: "charlie four", expect: "c4" },
  { fen: START, say: "knight c three", expect: "Nc3" },
  { fen: START, say: "a three", expect: "a3" },
  { fen: START, say: "hotel four", expect: "h4" },
  { fen: ITALIAN, say: "castle", expect: "O-O" },
  { fen: ITALIAN, say: "short castle", expect: "O-O" },
  { fen: ITALIAN, say: "castle king side", expect: "O-O" },
  { fen: ITALIAN, say: "c takes d four", expect: "cxd4" },
  { fen: ITALIAN, say: "knight takes d four", expect: "Nxd4" },
  { fen: ITALIAN, say: "bishop takes f seven", expect: "Bxf7+" },
  { fen: ITALIAN, say: "bishop takes f seven check", expect: "Bxf7+" },
  { fen: ITALIAN, say: "e five", expect: "e5" },
  { fen: ITALIAN, say: "queen takes d four", expect: "Qxd4" },
  { fen: ITALIAN, say: "bishop takes pawn", expect: "Bxf7+" },
  { fen: CASTLES, say: "long castle", expect: "O-O-O" },
  { fen: CASTLES, say: "castle queen side", expect: "O-O-O" },
  { fen: CASTLES, say: "king side castle", expect: "O-O" },
  { fen: CASTLES, say: "rook b one", expect: "Rb1" },
  { fen: CASTLES, say: "queen e two", expect: "Qe2" },
  { fen: CASTLES, say: "king f one", expect: "Kf1" },
  { fen: CASTLES, say: "bishop g five", expect: "Bg5" },
  { fen: CASTLES, say: "knight h four", expect: "Nh4" },
  { fen: PROMO, say: "b eight queen", expect: "b8=Q" },
  { fen: PROMO, say: "b eight promote knight", expect: "b8=N" },
  { fen: PROMO, say: "bravo eight rook", expect: "b8=R" },
  { fen: PROMO, say: "king f two", expect: "Kf2" },
  { fen: BLACK, say: "knight c six", expect: "Nc6" },
  { fen: BLACK, say: "d six", expect: "d6" },
  { fen: BLACK, say: "knight f six", expect: "Nf6" },
  { fen: BLACK, say: "takeback", expect: "cmd:takeback" },
  { fen: BLACK, say: "resign", expect: "cmd:resign" },
  { fen: BLACK, say: "stop listening", expect: "cmd:mic-off" },
  { fen: BLACK, say: "yes", expect: "choice:yes" },
  { fen: BLACK, say: "no", expect: "choice:no" },
];

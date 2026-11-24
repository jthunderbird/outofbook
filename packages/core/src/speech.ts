// How the app says a move out loud: "Nxe5+" is "Knight takes e5, check".
const PIECE: Record<string, string> = { K: "King", Q: "Queen", R: "Rook", B: "Bishop", N: "Knight" };

export function sanToSpeech(san: string): string {
  if (san.startsWith("O-O-O")) return "Castles long" + tail(san);
  if (san.startsWith("O-O")) return "Castles short" + tail(san);
  const m = /^([KQRBN])?([a-h])?([1-8])?(x)?([a-h][1-8])(=([QRBN]))?/.exec(san);
  if (!m) return san;
  const [, piece, fromFile, fromRank, takes, to, , promo] = m;
  const words = [
    piece ? PIECE[piece] : "",
    fromFile && (piece || !takes) ? fromFile : "",
    fromRank ?? "",
    takes ? (piece ? "takes" : `${fromFile} takes`) : "",
    to,
    promo ? `promotes to ${PIECE[promo].toLowerCase()}` : "",
  ];
  const text = words.filter(Boolean).join(" ");
  return text.charAt(0).toUpperCase() + text.slice(1) + tail(san);
}

const tail = (san: string) => (san.endsWith("#") ? ", checkmate" : san.endsWith("+") ? ", check" : "");

/**
 * Splits streamed text into finished sentences (spoken while the rest arrives) and
 * the unfinished rest. A move number ("13." or "13...") is not a sentence end.
 */
export function finishedSentences(text: string): [string[], string] {
  const out: string[] = [];
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    if (!".!?".includes(text[i])) continue;
    const next = text[i + 1];
    if (next !== undefined && !/\s/.test(next)) continue;
    if (next === undefined) continue; // the text may go on: wait for what follows
    const word =
      text
        .slice(start, i + 1)
        .trim()
        .split(/\s+/)
        .pop() ?? "";
    if (/^\d+\.+$/.test(word)) continue;
    const sentence = text.slice(start, i + 1).trim();
    if (sentence) out.push(sentence);
    start = i + 1;
  }
  return [out, text.slice(start)];
}

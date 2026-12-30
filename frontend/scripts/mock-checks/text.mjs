export const VI = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;
export const US_SPELLING =
  /\b(color|favor|favorite|center|catalog|organiz\w*|realiz\w*|recogniz\w*|optimiz\w*|behavior|neighbor|traveled|theater|analyz\w*|apologiz\w*|mom)\b/i;

export const norm = (s) => s.replace(/\*\*/g, "").replace(/\s+/g, " ").trim();

const IRREGULAR = {
  caught: "catch",
  broke: "break",
  broken: "break",
  heard: "hear",
  ran: "run",
  took: "take",
  went: "go",
  made: "make",
};
export const words = (s) => (s.toLowerCase().match(/[a-z']+/g) ?? []).map((w) => IRREGULAR[w] ?? w);
const pre = (w) => w.slice(0, Math.min(4, w.length));
export const sameStem = (a, b) => a.length >= 3 && b.length >= 3 && (a.startsWith(pre(b)) || b.startsWith(pre(a)));

// Loose on purpose: it is enough for "heard" to match "hear".
export function looseMatch(text, term) {
  const tw = words(term).filter((w) => w.length >= 3);
  const xs = words(text);
  if (tw.length === 0) return false;
  return tw.filter((w) => xs.some((x) => sameStem(x, w))).length / tw.length >= 0.5;
}

export const transcriptWords = (lesson) => new Set(words(lesson.transcript.map((s) => norm(s.text)).join(" ")));

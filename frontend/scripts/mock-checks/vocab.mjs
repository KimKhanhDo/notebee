import { looseMatch, transcriptWords, US_SPELLING, words } from "./text.mjs";

const PARTS_OF_SPEECH = [
  "NOUN",
  "VERB",
  "ADJECTIVE",
  "ADVERB",
  "NOUN_PHRASE",
  "VERB_PHRASE",
  "PHRASAL_VERB",
  "IDIOM",
  "EXPRESSION",
];

export function checkVocab(lesson, raw, err) {
  if (raw) checkSourceVocab(lesson.vocab, raw, err);
  const plainWords = transcriptWords(lesson);
  for (const v of lesson.vocab) {
    checkWord(v, err);
    if (lesson.transcriptSource === "NONE") {
      if (v.exampleFromLesson) err(v.term, "NONE but has exampleFromLesson");
    } else checkLessonExample(v, plainWords, err);
  }
}

function sourceVocab(raw) {
  const m = raw.match(/^\s*vocabulary\s*$/im);
  if (!m) return [];
  const rest = raw.slice(m.index + m[0].length);
  return rest
    .split(/\n\s*\n/)
    .map((b) => b.trim().split("\n")[0]?.trim())
    .filter((t) => t && !/©|bbclearningenglish|^answers$/i.test(t) && !/Page \d/.test(t))
    .filter((t) => !/^(the reading room|6 minute english)/i.test(t));
}

function checkSourceVocab(vocab, raw, err) {
  for (const t of sourceVocab(raw)) {
    const v = vocab.find((x) => x.term.toLowerCase() === t.toLowerCase());
    if (!v) err("vocab", `missing source vocabulary: "${t}"`);
    else if (!v.fromSource) err("vocab", `"${t}" must have fromSource: true`);
  }
}

function checkWord(v, err) {
  if (!PARTS_OF_SPEECH.includes(v.partOfSpeech)) err(v.term, `invalid partOfSpeech`);
  if (!v.meaning || !v.exampleExtra) err(v.term, "missing meaning or extra example");
  if (US_SPELLING.test(v.exampleExtra)) err(v.term, `American spelling: ${v.exampleExtra}`);
}

function checkLessonExample(v, plainWords, err) {
  if (!v.exampleFromLesson) {
    err(v.term, "missing lesson example");
    return;
  }
  const ws = words(v.exampleFromLesson);
  const hit = ws.filter((w) => plainWords.has(w)).length / ws.length;
  if (hit < 0.9) err(v.term, `lesson example does not match the transcript (${Math.round(hit * 100)}%)`);
  if (!looseMatch(v.exampleFromLesson, v.term)) err(v.term, "lesson example does not contain the word");
}

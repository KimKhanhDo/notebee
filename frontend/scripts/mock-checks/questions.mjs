import { looseMatch, norm, sameStem, transcriptWords, US_SPELLING, VI, words } from "./text.mjs";

const TYPE_CHECKS = {
  FILL_TYPING: checkTyped,
  NATIVE_TO_EN_TYPING: checkTyped,
  MCQ_FILL: checkTermOptions,
  MCQ_SITUATION: checkSituation,
  MCQ_CORRECT_USAGE: checkUsage,
  EN_TO_NATIVE: checkMeaningOptions,
  NATIVE_TO_EN_CHOICE: checkTermOptions,
  CONTEXT_MEANING: checkContextMeaning,
};
const TYPES = Object.keys(TYPE_CHECKS);
const BLANK = ["FILL_TYPING", "NATIVE_TO_EN_TYPING", "MCQ_FILL", "NATIVE_TO_EN_CHOICE"];
const FROM_NATIVE = ["NATIVE_TO_EN_TYPING", "NATIVE_TO_EN_CHOICE"];

export function checkQuestions(lesson, questions, err) {
  checkEach(lesson, questions, err);
  checkCoverage(lesson, questions, err);
}

function checkEach(lesson, questions, err) {
  const vocabById = Object.fromEntries(lesson.vocab.map((v) => [v.id, v]));
  const lessonWords = {
    terms: lesson.vocab.map((v) => v.term.toLowerCase()),
    meanings: new Set(lesson.vocab.map((v) => v.meaning)),
    plainWords: transcriptWords(lesson),
  };
  const ids = new Set();
  for (const q of questions) {
    const tag = `${q.id}`;
    const word = vocabById[q.vocabId];
    if (ids.has(q.id)) err(tag, "duplicate id");
    ids.add(q.id);
    if (!word) {
      err(tag, "unknown vocabId");
      continue;
    }
    checkText(q, err);
    checkPrompt(q, word, err);
    TYPE_CHECKS[q.type]?.(q, word, err, lessonWords);
    if (q.stale !== word.updatedAt > q.createdAt) err(tag, "stale does not match the word's updatedAt");
  }
}

function checkText(q, err) {
  if (!TYPES.includes(q.type)) err(q.id, "invalid type");
  if (VI.test(q.prompt)) err(q.id, "prompt contains Vietnamese");
  if (US_SPELLING.test(q.prompt + " " + (q.options ?? []).join(" "))) err(q.id, "American spelling");
}

function checkPrompt(q, word, err) {
  const blank = BLANK.includes(q.type);
  const fromNative = FROM_NATIVE.includes(q.type);
  if (blank && (q.prompt.match(/___/g) ?? []).length !== 1) err(q.id, "needs exactly one ___ blank");
  if (fromNative && !q.nativePrompt) err(q.id, "missing nativePrompt");
  if (!fromNative && q.nativePrompt) err(q.id, "only NATIVE_TO_EN_* questions have a nativePrompt");
  if (blank && q.prompt.toLowerCase().includes(q.answer.toLowerCase())) err(q.id, "answer appears in the prompt");
  if (word.exampleFromLesson && norm(q.prompt).includes(norm(word.exampleFromLesson)))
    err(q.id, "prompt repeats the lesson example");
}

function checkTyped(q, word, err) {
  if (q.options) err(q.id, "typing question must not have options");
  if (!looseMatch(q.answer, word.term)) err(q.id, `answer "${q.answer}" does not match term "${word.term}"`);
}

const wrongOptions = (q) => (q.options ?? []).filter((x) => x !== q.answer);

function checkFourOptions(q, err) {
  const options = q.options ?? [];
  if (options.length !== 4 || new Set(options).size !== 4) err(q.id, "needs exactly 4 distinct options");
  if (!options.includes(q.answer)) err(q.id, "answer is not among the options");
}

function checkTermOptions(q, word, err, { terms, plainWords }) {
  checkFourOptions(q, err);
  if (!looseMatch(q.answer, word.term)) err(q.id, "answer does not match the term");
  for (const x of wrongOptions(q)) {
    const real =
      terms.some((t) => looseMatch(x, t)) || words(x).every((w) => [...plainWords].some((p) => sameStem(p, w)));
    if (!real) err(q.id, `wrong option "${x}" is not a word from the lesson`);
  }
}

function checkMeaningOptions(q, word, err, { meanings }) {
  checkFourOptions(q, err);
  if (q.answer !== word.meaning) err(q.id, "answer must be the word's meaning");
  for (const x of wrongOptions(q)) if (!meanings.has(x)) err(q.id, `option "${x}" is not the meaning of a lesson word`);
}

function checkContextMeaning(q, word, err, lessonWords) {
  checkMeaningOptions(q, word, err, lessonWords);
  if (!/\*\*.+\*\*/.test(q.prompt)) err(q.id, "missing bold word");
}

function checkSituation(q, word, err, { terms }) {
  checkFourOptions(q, err);
  if (looseMatch(q.prompt, word.term)) err(q.id, "the situation gives away the word");
  if (!looseMatch(q.answer, word.term)) err(q.id, "correct sentence does not contain the word");
  for (const x of wrongOptions(q))
    if (!terms.some((t) => t !== word.term.toLowerCase() && looseMatch(x, t)))
      err(q.id, `wrong option uses no other lesson word: "${x}"`);
}

function checkUsage(q, word, err) {
  checkFourOptions(q, err);
  for (const x of q.options ?? [])
    if (!looseMatch(x, word.term)) err(q.id, `sentence does not contain the word: "${x}"`);
}

function checkCoverage(lesson, questions, err) {
  if (lesson.status !== "READY") {
    if (questions.length) err("lesson", `status ${lesson.status} but has questions`);
    return;
  }
  for (const v of lesson.vocab)
    for (const t of TYPES)
      if (!questions.some((q) => q.vocabId === v.id && q.type === t)) err(v.term, `missing question of type ${t}`);
}

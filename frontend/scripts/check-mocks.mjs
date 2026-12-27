// Checks the mock files against docs/ai-content.md, "Automatic checks". Run: node scripts/check-mocks.mjs
// Also a prototype of the automatic checks in P5 (to be rewritten in Java).
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "src", "mocks");
const DATA = join(root, "data");
const RAW = join(root, "raw");

const ENUMS = {
  status: ["GENERATING_QUIZ", "READY", "FAILED"],
  level: ["EASY", "MEDIUM", "HARD"],
  source: ["PASTE", "PDF", "NONE"],
  pos: ["NOUN", "VERB", "ADJECTIVE", "ADVERB", "NOUN_PHRASE", "VERB_PHRASE", "PHRASAL_VERB", "IDIOM", "EXPRESSION"],
  qtype: [
    "FILL_TYPING",
    "NATIVE_TO_EN_TYPING",
    "MCQ_FILL",
    "MCQ_SITUATION",
    "MCQ_CORRECT_USAGE",
    "EN_TO_NATIVE",
    "NATIVE_TO_EN_CHOICE",
    "CONTEXT_MEANING",
  ],
};
const MCQ = [
  "MCQ_FILL",
  "MCQ_SITUATION",
  "MCQ_CORRECT_USAGE",
  "EN_TO_NATIVE",
  "NATIVE_TO_EN_CHOICE",
  "CONTEXT_MEANING",
];
const TYPING = ["FILL_TYPING", "NATIVE_TO_EN_TYPING"];
const BLANK = ["FILL_TYPING", "NATIVE_TO_EN_TYPING", "MCQ_FILL", "NATIVE_TO_EN_CHOICE"];
const TERM_OPTIONS = ["MCQ_FILL", "NATIVE_TO_EN_CHOICE"];
const MEANING_OPTIONS = ["EN_TO_NATIVE", "CONTEXT_MEANING"];
const VI = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;
const US_SPELLING =
  /\b(color|favor|favorite|center|catalog|organiz\w*|realiz\w*|recogniz\w*|optimiz\w*|behavior|neighbor|traveled|theater|analyz\w*|apologiz\w*|mom)\b/i;

const norm = (s) => s.replace(/\*\*/g, "").replace(/\s+/g, " ").trim();
// Common irregular verbs, mapped to their base form before comparing.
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
const words = (s) => (s.toLowerCase().match(/[a-z']+/g) ?? []).map((w) => IRREGULAR[w] ?? w);
const pre = (w) => w.slice(0, Math.min(4, w.length));
const sameStem = (a, b) => a.length >= 3 && b.length >= 3 && (a.startsWith(pre(b)) || b.startsWith(pre(a)));

// Loose match: at least half of the term's words (3+ letters) have a word
// with the same stem in the text. Enough for "heard" ~ "hear", "boosted" ~ "boost", "cues" ~ "cue".
function looseMatch(text, term) {
  const tw = words(term).filter((w) => w.length >= 3);
  const xs = words(text);
  if (tw.length === 0) return false;
  return tw.filter((w) => xs.some((x) => sameStem(x, w))).length / tw.length >= 0.5;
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

let errors = 0;
const err = (f, msg) => {
  errors++;
  console.log(`  ✗ ${f}: ${msg}`);
};

for (const file of readdirSync(DATA).filter((f) => f.endsWith(".json"))) {
  console.log(`\n${file}`);
  const {
    lesson: L,
    questions: Q,
    sessions: S = null,
    attempts: A,
  } = JSON.parse(readFileSync(join(DATA, file), "utf8"));
  const slug = file.replace(/^lesson-/, "").replace(/\.json$/, "");
  const rawPath = join(RAW, `${slug}.txt`);
  const raw = existsSync(rawPath) ? readFileSync(rawPath, "utf8") : null;

  // --- Lesson ---
  if (!ENUMS.status.includes(L.status)) err("lesson", `invalid status: ${L.status}`);
  if (!ENUMS.level.includes(L.level)) err("lesson", `invalid level: ${L.level}`);
  if (!ENUMS.source.includes(L.transcriptSource)) err("lesson", `invalid transcriptSource`);
  if (L.topics.length > 5) err("lesson", "more than 5 topics");
  const isNone = L.transcriptSource === "NONE";
  if (isNone && (L.transcript.length || L.summary)) err("lesson", "NONE but has transcript/summary");
  if (!isNone && !L.transcript.length) err("lesson", "missing transcript");

  // --- Description: one short English line for the S1 card; optional ---
  if (L.description !== undefined) {
    const d = L.description;
    if (!d.trim()) err("description", "empty");
    if (d.length > 150) err("description", `${d.length} characters (max 150)`);
    if (VI.test(d)) err("description", "contains Vietnamese");
    if (US_SPELLING.test(d)) err("description", "American spelling");
    if (d.includes(String.fromCharCode(0x2014))) err("description", "contains an em dash");
  }

  // --- Transcript: each segment must appear in the source text ---
  const plain = L.transcript.map((s) => norm(s.text)).join(" ");
  if (raw) {
    const r = norm(raw);
    for (const s of L.transcript)
      if (!r.includes(norm(s.text))) err(`segment ${s.order}`, "does not match the source text");
  }

  // --- Vocabulary ---
  const terms = L.vocab.map((v) => v.term.toLowerCase());
  if (raw) {
    for (const t of sourceVocab(raw)) {
      const v = L.vocab.find((x) => x.term.toLowerCase() === t.toLowerCase());
      if (!v) err("vocab", `missing source vocabulary: "${t}"`);
      else if (!v.fromSource) err("vocab", `"${t}" must have fromSource: true`);
    }
  }
  const plainWords = new Set(words(plain));
  for (const v of L.vocab) {
    if (!ENUMS.pos.includes(v.partOfSpeech)) err(v.term, `invalid partOfSpeech`);
    if (!v.meaning || !v.exampleExtra) err(v.term, "missing meaning or extra example");
    if (US_SPELLING.test(v.exampleExtra)) err(v.term, `American spelling: ${v.exampleExtra}`);
    if (isNone) {
      if (v.exampleFromLesson) err(v.term, "NONE but has exampleFromLesson");
      continue;
    }
    if (!v.exampleFromLesson) {
      err(v.term, "missing lesson example");
      continue;
    }
    const ws = words(v.exampleFromLesson);
    const hit = ws.filter((w) => plainWords.has(w)).length / ws.length;
    if (hit < 0.9) err(v.term, `lesson example does not match the transcript (${Math.round(hit * 100)}%)`);
    if (!looseMatch(v.exampleFromLesson, v.term)) err(v.term, "lesson example does not contain the word");
  }

  // --- Questions ---
  const vocabById = Object.fromEntries(L.vocab.map((v) => [v.id, v]));
  const meanings = new Set(L.vocab.map((v) => v.meaning));
  const ids = new Set();
  for (const q of Q) {
    const tag = `${q.id}`;
    const v = vocabById[q.vocabId];
    if (ids.has(q.id)) err(tag, "duplicate id");
    ids.add(q.id);
    if (!v) {
      err(tag, "unknown vocabId");
      continue;
    }
    if (!ENUMS.qtype.includes(q.type)) err(tag, "invalid type");
    if (VI.test(q.prompt)) err(tag, "prompt contains Vietnamese");
    if (US_SPELLING.test(q.prompt + " " + (q.options ?? []).join(" "))) err(tag, "American spelling");
    if (BLANK.includes(q.type) && (q.prompt.match(/___/g) ?? []).length !== 1) err(tag, "needs exactly one ___ blank");
    if (["NATIVE_TO_EN_TYPING", "NATIVE_TO_EN_CHOICE"].includes(q.type) && !q.nativePrompt)
      err(tag, "missing nativePrompt");
    if (!["NATIVE_TO_EN_TYPING", "NATIVE_TO_EN_CHOICE"].includes(q.type) && q.nativePrompt)
      err(tag, "only NATIVE_TO_EN_* questions have a nativePrompt");
    if (BLANK.includes(q.type) && q.prompt.toLowerCase().includes(q.answer.toLowerCase()))
      err(tag, "answer appears in the prompt");
    if (v.exampleFromLesson && norm(q.prompt).includes(norm(v.exampleFromLesson)))
      err(tag, "prompt repeats the lesson example");
    if (TYPING.includes(q.type)) {
      if (q.options) err(tag, "typing question must not have options");
      if (!looseMatch(q.answer, v.term)) err(tag, `answer "${q.answer}" does not match term "${v.term}"`);
    }
    if (MCQ.includes(q.type)) {
      const o = q.options ?? [];
      if (o.length !== 4 || new Set(o).size !== 4) err(tag, "needs exactly 4 distinct options");
      if (!o.includes(q.answer)) err(tag, "answer is not among the options");
      const wrong = o.filter((x) => x !== q.answer);
      if (TERM_OPTIONS.includes(q.type)) {
        if (!looseMatch(q.answer, v.term)) err(tag, "answer does not match the term");
        for (const x of wrong) {
          const real =
            terms.some((t) => looseMatch(x, t)) || words(x).every((w) => [...plainWords].some((p) => sameStem(p, w)));
          if (!real) err(tag, `wrong option "${x}" is not a word from the lesson`);
        }
      }
      if (MEANING_OPTIONS.includes(q.type)) {
        if (q.answer !== v.meaning) err(tag, "answer must be the word's meaning");
        for (const x of wrong) if (!meanings.has(x)) err(tag, `option "${x}" is not the meaning of a lesson word`);
      }
      if (q.type === "MCQ_SITUATION") {
        if (looseMatch(q.prompt, v.term)) err(tag, "the situation gives away the word");
        if (!looseMatch(q.answer, v.term)) err(tag, "correct sentence does not contain the word");
        for (const x of wrong)
          if (!terms.some((t) => t !== v.term.toLowerCase() && looseMatch(x, t)))
            err(tag, `wrong option uses no other lesson word: "${x}"`);
      }
      if (q.type === "MCQ_CORRECT_USAGE")
        for (const x of o) if (!looseMatch(x, v.term)) err(tag, `sentence does not contain the word: "${x}"`);
      if (q.type === "CONTEXT_MEANING" && !/\*\*.+\*\*/.test(q.prompt)) err(tag, "missing bold word");
    }
    if (q.stale !== v.updatedAt > q.createdAt) err(tag, "stale does not match the word's updatedAt");
  }

  // Question bank: a READY lesson has 1 question per type per word (ai-content.md, "The two AI calls")
  if (L.status === "READY") {
    for (const v of L.vocab)
      for (const t of ENUMS.qtype)
        if (!Q.some((q) => q.vocabId === v.id && q.type === t)) err(v.term, `missing question of type ${t}`);
  } else if (Q.length) err("lesson", `status ${L.status} but has questions`);

  // --- Quiz session (one quiz run) ---
  if (!Array.isArray(S)) err("file", "missing sessions array");
  for (const s of S ?? []) {
    if (s.lessonId !== L.id) err(s.id, `lessonId ${s.lessonId} is not this lesson (${L.id})`);
    if (!["MULTIPLE_CHOICE", "FILL_IN", "MIXED"].includes(s.mode)) err(s.id, `invalid mode: ${s.mode}`);
    if (!Number.isInteger(s.questionCount) || s.questionCount < 1)
      err(s.id, "questionCount must be a positive integer");
    const answered = new Set(A.filter((a) => a.sessionId === s.id).map((a) => a.questionId)).size;
    if (answered > s.questionCount) err(s.id, `${answered} questions answered but questionCount is ${s.questionCount}`);
    if (!Array.isArray(s.questionIds) || s.questionIds.length !== s.questionCount)
      err(s.id, "questionIds must list the run's questionCount questions, in order");
    for (const id of s.questionIds ?? []) {
      const q = Q.find((x) => x.id === id);
      if (!q) err(s.id, `questionIds: unknown question ${id}`);
      else if (q.stale && new Date(L.vocab.find((v) => v.id === q.vocabId)?.updatedAt) < new Date(s.startedAt))
        err(s.id, `questionIds: ${id} was already stale when the run started`);
    }
    const outside = A.find((a) => a.sessionId === s.id && !(s.questionIds ?? []).includes(a.questionId));
    if (outside) err(outside.id, "answers a question that is not in its run");
    const early = A.find((a) => a.sessionId === s.id && new Date(a.answeredAt) < new Date(s.startedAt));
    if (early) err(early.id, "answered before its session started");
  }

  // --- Attempt ---
  for (const a of A) {
    if (!(S ?? []).some((s) => s.id === a.sessionId)) err(a.id, `unknown sessionId ${a.sessionId}`);
    const q = Q.find((x) => x.id === a.questionId);
    if (!q) {
      err(a.id, "unknown questionId");
      continue;
    }
    // The server copies these from the question, so the history follows the word.
    if (a.vocabId !== q.vocabId) err(a.id, `vocabId ${a.vocabId} but its question is about ${q.vocabId}`);
    if (a.questionType !== q.type) err(a.id, `questionType ${a.questionType} but its question is ${q.type}`);
    const ok = [q.answer, ...(q.acceptedAnswers ?? [])].some(
      (x) => x.toLowerCase() === a.userAnswer.trim().toLowerCase(),
    );
    if (ok !== a.correct) err(a.id, `correct=${a.correct} but re-marking gives ${ok}`);
  }

  const speakers = [...new Set(L.transcript.map((s) => s.speaker).filter(Boolean))];
  console.log(
    `  ${L.status} · ${L.vocab.length} words (${L.vocab.filter((v) => v.fromSource).length} fromSource) · ${Q.length} questions · ${(S ?? []).length} sessions · ${A.length} attempts · ${L.transcript.length} segments${speakers.length ? ` · speakers: ${speakers.join(", ")}` : ""}`,
  );
}

console.log(errors ? `\n${errors} errors` : "\nNo errors");
process.exit(errors ? 1 : 0);

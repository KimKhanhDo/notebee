// Picks the questions for one quiz run, in a lesson or a review, from the stored bank (screens.md, "How questions are picked").
// Pure: the same inputs and random source give the same run. The backend ports it in P4.
import { mustExist } from "../../lib/mustExist";
import type { Attempt, Question, QuestionType, QuizMode } from "../../types";
import { CHOICE_TYPES, FILL_IN_TYPES, PER_WORD } from "./modes";

// History is read by word and question type, so it survives a word being edited and its questions made again.
export type AnswerRecord = Pick<Attempt, "vocabId" | "questionType" | "correct" | "answeredAt">;

export interface PickInput {
  vocabIds: string[]; // the lesson's words
  questions: Question[]; // the lesson's question bank, stale ones included
  attempts: AnswerRecord[]; // this learner's past answers; answers on words not in vocabIds are ignored
  kind: QuizMode;
  random?: () => number; // in [0, 1); Math.random by default
}

// Rule 1 and 2 as a rank: last answer wrong, then never answered, then last answer right.
const WRONG = 0;
const NEVER = 1;
const RIGHT = 2;

export function pickQuestions({ vocabIds, questions, attempts, kind, random = Math.random }: PickInput): Question[] {
  const fresh = questions.filter((q) => !q.stale);
  const { rank } = readHistory(attempts);
  const used = new Map<QuestionType, number>(); // rule 3: uses so far in this run
  const { fillIn, choice } = PER_WORD[kind];
  const picked: Question[] = [];

  for (const vocabId of shuffle([...vocabIds], random)) {
    const own = fresh.filter((q) => q.vocabId === vocabId);
    const take = (group: QuestionType[], n: number) => {
      const types = group.filter((t) => own.some((q) => q.type === t));
      // One question per type; if the bank holds several of a type, any one will do.
      return sortTypes(vocabId, types, rank, used, random)
        .slice(0, n)
        .map((t) =>
          pickOne(
            own.filter((q) => q.type === t),
            random,
          ),
        );
    };
    const chosen = [...take(FILL_IN_TYPES, fillIn), ...take(CHOICE_TYPES, choice)];
    for (const q of chosen) used.set(q.type, (used.get(q.type) ?? 0) + 1);
    picked.push(...chosen);
  }

  return spreadOut(picked, random);
}

// A review is 30 questions across lessons, and a "My mistakes" review 10 (screens.md, "In a review").
export const REVIEW_SIZE = 30;
export const MISTAKES_REVIEW_SIZE = 10;

export interface ReviewPickInput {
  vocabIds: string[]; // the chosen words, from any number of lessons
  mistakeIds: string[]; // this learner's mistake list; words not in vocabIds are ignored
  questions: Question[]; // the chosen words' question banks, stale ones included
  attempts: AnswerRecord[]; // this learner's past answers; answers on words not in vocabIds are ignored
  kind: QuizMode;
  size?: number; // questions in the run: REVIEW_SIZE by default, MISTAKES_REVIEW_SIZE for "My mistakes"
  random?: () => number; // in [0, 1); Math.random by default
}

export function pickReviewQuestions({
  vocabIds,
  mistakeIds,
  questions,
  attempts,
  kind,
  size = REVIEW_SIZE,
  random = Math.random,
}: ReviewPickInput): Question[] {
  const { fillIn, choice } = PER_WORD[kind];
  const kindTypes = [...(fillIn ? FILL_IN_TYPES : []), ...(choice ? CHOICE_TYPES : [])];

  // The fresh questions of the chosen kind, by word and type. A word is struck off a type once it is used.
  const left = new Map<string, Map<QuestionType, Question[]>>();
  const chosen = new Set(vocabIds);
  for (const q of questions) {
    if (q.stale || !chosen.has(q.vocabId) || !kindTypes.includes(q.type)) continue;
    const own = left.get(q.vocabId) ?? new Map<QuestionType, Question[]>();
    own.set(q.type, [...(own.get(q.type) ?? []), q]);
    left.set(q.vocabId, own);
  }

  // 1. Mistake list first, then the oldest latest answer (never answered counts as oldest), then random.
  const { rank, lastSeen } = readHistory(attempts);
  const mistakes = new Set(mistakeIds);
  const order = [...new Set(vocabIds)]
    .flatMap((vocabId) => {
      const own = left.get(vocabId);
      if (!own) return [];
      const mistake = mistakes.has(vocabId) ? 0 : 1;
      return [{ vocabId, own, mistake, seen: lastSeen.get(vocabId) ?? -Infinity, tie: random() }];
    })
    .sort((a, b) => a.mistake - b.mistake || a.seen - b.seen || a.tie - b.tie)
    .slice(0, size); // 2. with as many words as the run has questions, or more, the first ones get 1 question each

  // 3. With fewer, each round gives every word one more type, in the same order, until the run is full.
  // Mixed keeps 1 typed question in 3: after n questions, about n / 3 are typed. A random phase moves
  // the typed places from run to run without changing the total.
  const fillInShare = fillIn / (fillIn + choice);
  const phase = random();
  const used = new Map<QuestionType, number>();
  const picked: Question[] = [];
  let typedCount = 0;
  for (let added = true; added && picked.length < size;) {
    added = false;
    for (const { vocabId, own } of order) {
      if (picked.length === size) break;
      if (own.size === 0) continue;
      // The group the share asks for; the other one if this word has none left of it, or if only the
      // other one holds a type the learner last got wrong (rule 1 comes before the share).
      const typedFirst = typedCount < Math.floor(fillInShare * (picked.length + 1) + phase);
      const typed = [...own.keys()].filter((t) => FILL_IN_TYPES.includes(t));
      const tapped = [...own.keys()].filter((t) => !FILL_IN_TYPES.includes(t));
      const [first, other] = typedFirst ? [typed, tapped] : [tapped, typed];
      const wrong = (types: QuestionType[]) => types.some((t) => rank(vocabId, t) === WRONG);
      const group = first.length && (wrong(first) || !wrong(other)) ? first : other;
      const type = sortTypes(vocabId, group, rank, used, random)[0];
      picked.push(pickOne(mustExist(own.get(type)), random));
      own.delete(type);
      used.set(type, (used.get(type) ?? 0) + 1);
      if (FILL_IN_TYPES.includes(type)) typedCount++;
      added = true;
    }
  }

  // 4. Shuffle as in a lesson quiz.
  return spreadOut(picked, random);
}

// The learner's history: the latest answer per (word, type), and when each word was last answered.
// Times are compared as instants, since stored times may carry different offsets ("Z", "+11:00").
function readHistory(attempts: AnswerRecord[]) {
  const latest = new Map<string, { correct: boolean; at: number }>();
  const lastSeen = new Map<string, number>();
  for (const a of attempts) {
    const key = historyKey(a.vocabId, a.questionType);
    const at = Date.parse(a.answeredAt);
    if (at > (latest.get(key)?.at ?? -Infinity)) latest.set(key, { correct: a.correct, at });
    if (at > (lastSeen.get(a.vocabId) ?? -Infinity)) lastSeen.set(a.vocabId, at);
  }
  const rank = (vocabId: string, type: QuestionType) => {
    const a = latest.get(historyKey(vocabId, type));
    return !a ? NEVER : a.correct ? RIGHT : WRONG;
  };
  return { rank, lastSeen };
}

// A word's types in the order of rules 1 to 4: last answer wrong, never answered, least used in this run, random.
function sortTypes(
  vocabId: string,
  types: QuestionType[],
  rank: (vocabId: string, type: QuestionType) => number,
  used: Map<QuestionType, number>,
  random: () => number,
): QuestionType[] {
  return types
    .map((t) => ({ t, rank: rank(vocabId, t), uses: used.get(t) ?? 0, tie: random() }))
    .sort((a, b) => a.rank - b.rank || a.uses - b.uses || a.tie - b.tie)
    .map(({ t }) => t);
}

const historyKey = (vocabId: string, type: QuestionType) => `${vocabId}|${type}`;

function pickOne<T>(xs: T[], random: () => number): T {
  return xs[Math.floor(random() * xs.length)];
}

// A shuffled copy, e.g. a question's options for one run.
export function shuffled<T>(xs: readonly T[], random: () => number = Math.random): T[] {
  return shuffle([...xs], random);
}

function shuffle<T>(xs: T[], random: () => number): T[] {
  for (let i = xs.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [xs[i], xs[j]] = [xs[j], xs[i]];
  }
  return xs;
}

// Questions about the same word stand at least this far apart when the words allow it, so the
// answer to one is not in view above the other (screens.md, "How questions are picked").
const GAP = 3;

// Random order that keeps questions about the same word at least GAP apart; when the words are too
// few for that, at least not next to each other, when that is possible.
function spreadOut(questions: Question[], random: () => number): Question[] {
  return spreadApart(questions, random) ?? spreadNotNextTo(questions, random);
}

// At each step, a random question among those whose word was not placed in the last GAP - 1 places,
// in proportion to how many each word has left, but only one after which the rest can still be laid
// out GAP apart. Laying out the rest greedily (the word with most left first) succeeds whenever any
// layout does, so it tells which choices keep the rule. Undefined when no layout keeps it.
function spreadApart(questions: Question[], random: () => number): Question[] | undefined {
  const left = new Map<string, Question[]>();
  for (const q of shuffle([...questions], random)) left.set(q.vocabId, [...(left.get(q.vocabId) ?? []), q]);
  const counts = () => new Map([...left].map(([w, qs]) => [w, qs.length]));
  const placed: string[] = [];
  if (!greedyFits(counts(), placed)) return undefined;

  const out: Question[] = [];
  while (out.length < questions.length) {
    const recent = new Set(placed.slice(-(GAP - 1)));
    let options = [...left.keys()].filter((w) => !recent.has(w));
    let found: string | undefined;
    while (options.length && !found) {
      const pick = pickWeighted(options, left, random);
      const after = counts();
      after.set(pick, mustExist(after.get(pick)) - 1);
      if (greedyFits(after, [...placed, pick])) found = pick;
      else options = options.filter((w) => w !== pick);
    }
    const word = mustExist(found); // the greedy choice always fits, so a word is found
    const list = mustExist(left.get(word));
    out.push(mustExist(list.pop()));
    if (list.length === 0) left.delete(word);
    placed.push(word);
  }
  return out;
}

// Whether the words still to place (how many each has left) can follow `placed` GAP apart, laid out
// greedily: at each place, of the words not in the last GAP - 1 places, the one with most left;
// on a tie, the one placed longest ago.
function greedyFits(counts: Map<string, number>, placed: string[]): boolean {
  const left = new Map([...counts].filter(([, n]) => n > 0));
  const order = [...placed];
  const lastAt = (w: string) => order.lastIndexOf(w);
  while (left.size) {
    const recent = new Set(order.slice(-(GAP - 1)));
    const free = [...left].filter(([w]) => !recent.has(w));
    if (!free.length) return false;
    const [word, count] = free.reduce((a, b) =>
      b[1] > a[1] || (b[1] === a[1] && lastAt(b[0]) < lastAt(a[0])) ? b : a,
    );
    order.push(word);
    if (count === 1) left.delete(word);
    else left.set(word, count - 1);
  }
  return true;
}

// Random order with no two questions about the same word next to each other, when that is possible.
// At each step: if one word holds more than half of what is left, it must go now; otherwise pick a
// random question whose word differs from the one just placed.
function spreadNotNextTo(questions: Question[], random: () => number): Question[] {
  const left = new Map<string, Question[]>();
  for (const q of shuffle([...questions], random)) left.set(q.vocabId, [...(left.get(q.vocabId) ?? []), q]);

  const out: Question[] = [];
  let prev: string | undefined;
  for (let remaining = questions.length; remaining > 0; remaining--) {
    const forced = [...left].find(([w, qs]) => w !== prev && qs.length > remaining - qs.length)?.[0];
    const allowed = [...left.keys()].filter((w) => w !== prev);
    const word = forced ?? (allowed.length ? pickWeighted(allowed, left, random) : mustExist(prev));
    const list = mustExist(left.get(word));
    out.push(mustExist(list.pop()));
    if (list.length === 0) left.delete(word);
    prev = word;
  }
  return out;
}

// A word chosen in proportion to how many questions it has left, so every question is equally likely next.
function pickWeighted(words: string[], left: Map<string, Question[]>, random: () => number): string {
  const count = (w: string) => mustExist(left.get(w)).length;
  const total = words.reduce((n, w) => n + count(w), 0);
  let r = random() * total;
  for (const w of words) {
    r -= count(w);
    if (r < 0) return w;
  }
  return words[words.length - 1];
}

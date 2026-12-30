import { mustExist } from "../../../lib/mustExist";
import type { Question, QuestionType, QuizMode } from "../../../types";
import { CHOICE_TYPES, FILL_IN_TYPES, PER_WORD } from "../modes";
import { readHistory, sortTypes, WRONG, type AnswerRecord, type Rank } from "./history";
import { shuffle } from "./shuffle";
import { spreadOut } from "./spreadOut";

export interface PickInput {
  vocabIds: string[]; // the lesson's words
  questions: Question[]; // the lesson's question bank, stale ones included
  attempts: AnswerRecord[]; // this learner's past answers; answers on words not in vocabIds are ignored
  kind: QuizMode;
  random?: () => number; // in [0, 1); Math.random by default
}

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
  const left = bankByWord(vocabIds, questions, kind);
  const { rank, lastSeen } = readHistory(attempts);
  // 2. with as many words as the run has questions, or more, the first ones get 1 question each
  const order = orderWords(vocabIds, left, mistakeIds, lastSeen, random).slice(0, size);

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
      const typedFirst = typedCount < Math.floor(fillInShare * (picked.length + 1) + phase);
      const group = groupToTake(vocabId, [...own.keys()], typedFirst, rank);
      const type = sortTypes(vocabId, group, rank, used, random)[0];
      picked.push(pickOne(mustExist(own.get(type)), random));
      own.delete(type);
      used.set(type, (used.get(type) ?? 0) + 1);
      if (FILL_IN_TYPES.includes(type)) typedCount++;
      added = true;
    }
  }

  return spreadOut(picked, random);
}

type TypeBank = Map<QuestionType, Question[]>;

// By word and type. A type is struck off a word once it is used.
function bankByWord(vocabIds: string[], questions: Question[], kind: QuizMode) {
  const { fillIn, choice } = PER_WORD[kind];
  const kindTypes = [...(fillIn ? FILL_IN_TYPES : []), ...(choice ? CHOICE_TYPES : [])];
  const bank = new Map<string, TypeBank>();
  const chosen = new Set(vocabIds);
  for (const q of questions) {
    if (q.stale || !chosen.has(q.vocabId) || !kindTypes.includes(q.type)) continue;
    const own: TypeBank = bank.get(q.vocabId) ?? new Map();
    own.set(q.type, [...(own.get(q.type) ?? []), q]);
    bank.set(q.vocabId, own);
  }
  return bank;
}

// 1. Mistake list first, then the oldest latest answer (never answered counts as oldest), then random.
function orderWords(
  vocabIds: string[],
  bank: Map<string, TypeBank>,
  mistakeIds: string[],
  lastSeen: Map<string, number>,
  random: () => number,
) {
  const mistakes = new Set(mistakeIds);
  return [...new Set(vocabIds)]
    .flatMap((vocabId) => {
      const own = bank.get(vocabId);
      if (!own) return [];
      const mistake = mistakes.has(vocabId) ? 0 : 1;
      return [{ vocabId, own, mistake, seen: lastSeen.get(vocabId) ?? -Infinity, tie: random() }];
    })
    .sort((a, b) => a.mistake - b.mistake || a.seen - b.seen || a.tie - b.tie);
}

// The group the share asks for; the other one if this word has none left of it, or if only the
// other one holds a type the learner last got wrong (rule 1 comes before the share).
function groupToTake(vocabId: string, types: QuestionType[], typedFirst: boolean, rank: Rank) {
  const typed = types.filter((t) => FILL_IN_TYPES.includes(t));
  const tapped = types.filter((t) => !FILL_IN_TYPES.includes(t));
  const [first, other] = typedFirst ? [typed, tapped] : [tapped, typed];
  const wrong = (group: QuestionType[]) => group.some((t) => rank(vocabId, t) === WRONG);
  return first.length && (wrong(first) || !wrong(other)) ? first : other;
}

function pickOne<T>(xs: T[], random: () => number): T {
  return xs[Math.floor(random() * xs.length)];
}

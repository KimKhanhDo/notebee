// Made-up question banks and answers for the two picking tests.
import { CHOICE_TYPES, FILL_IN_TYPES } from "../constants/questionTypes";
import type { AnswerRecord } from "../features/quiz/picking/history";
import type { Question, QuestionType } from "../types";

const ALL_TYPES = [...FILL_IN_TYPES, ...CHOICE_TYPES];

export const SEEDS = Array.from({ length: 40 }, (_, i) => i + 1);

export function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

export const q = (vocabId: string, type: QuestionType, stale = false): Question => ({
  id: `${vocabId}:${type}`,
  vocabId,
  type,
  prompt: "p ___",
  answer: "a",
  stale,
  createdAt: "2026-11-20T00:00:00Z",
});

// n words, each with one question of every type.
export function bank(n: number) {
  const vocabIds = Array.from({ length: n }, (_, i) => `w${i + 1}`);
  return { vocabIds, questions: vocabIds.flatMap((v) => ALL_TYPES.map((t) => q(v, t))) };
}

let clock = 0;
// Each answer is later than the one made before it.
export const answer = (vocabId: string, type: QuestionType, correct: boolean): AnswerRecord => ({
  vocabId,
  questionType: type,
  correct,
  answeredAt: new Date(Date.UTC(2026, 10, 20, 0, 0, clock++)).toISOString(),
});

export const typesOf = (qs: Question[], vocabId: string) => qs.filter((x) => x.vocabId === vocabId).map((x) => x.type);
export const countOf = (qs: Question[], vocabId: string) => typesOf(qs, vocabId).length;
export const isTypedType = (type: QuestionType) => FILL_IN_TYPES.includes(type);
export const typedCount = (qs: Question[]) => qs.filter((x) => isTypedType(x.type)).length;

// The distances between one question about a word and the next one about it, over the whole run.
function gaps(qs: Question[]): number[] {
  const last = new Map<string, number>();
  return qs.flatMap((x, i) => {
    const before = last.get(x.vocabId);
    last.set(x.vocabId, i);
    return before === undefined ? [] : [i - before];
  });
}

// Infinity when no word repeats.
export const minGap = (qs: Question[]) => Math.min(...gaps(qs));
export const pairsCloserThan = (qs: Question[], distance: number) => gaps(qs).filter((g) => g < distance).length;

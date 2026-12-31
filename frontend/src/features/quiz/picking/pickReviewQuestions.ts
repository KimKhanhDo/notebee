import { CHOICE_TYPES, FILL_IN_TYPES } from "../../../constants/questionTypes";
import type { Question, QuizMode } from "../../../types";
import { readHistory, type AnswerRecord } from "./history";
import { shuffle } from "./shuffle";
import { spreadOut } from "./spreadOut";
import { bankByWord, groupOrder, questionTaker, typedLast, type TypeBank } from "./wordTypes";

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
  const { rank, lastSeen, isGoingWell } = readHistory(attempts);
  const bank = bankByWord(vocabIds, questions, kind);
  const words = orderWords(vocabIds, bank, mistakeIds, lastSeen, random).slice(0, size);
  // With a word for every question, each word gets 1, so the typed ones are shared out over the words.
  const typed = words.length === size ? wordsToType(words, isGoingWell, random) : undefined;
  const groupsOf = (vocabId: string) => {
    if (!typed) return groupOrder(kind, isGoingWell(vocabId));
    return [typed.has(vocabId) ? FILL_IN_TYPES : CHOICE_TYPES];
  };

  const take = questionTaker(rank, random);
  const picked: Question[] = [];
  // Each round gives every word one more question, until the run is full.
  for (let round = 0, added = true; added && picked.length < size; round++) {
    added = false;
    for (const { vocabId, own } of words) {
      if (picked.length === size) break;
      // Any type left, when the word has none of the group.
      const question = take(vocabId, own, groupsOf(vocabId)[round] ?? []) ?? take(vocabId, own, [...own.keys()]);
      if (!question) continue;
      picked.push(question);
      added = true;
    }
  }

  return typedLast(spreadOut(picked, random), isGoingWell);
}

// Mistake list first, then the oldest latest answer (never answered counts as oldest), then random.
function orderWords(
  vocabIds: string[],
  bank: Map<string, TypeBank>,
  mistakeIds: string[],
  lastSeen: (vocabId: string) => number | undefined,
  random: () => number,
) {
  const mistakes = new Set(mistakeIds);
  return [...new Set(vocabIds)]
    .flatMap((vocabId) => {
      const own = bank.get(vocabId);
      if (!own) return [];
      const mistake = mistakes.has(vocabId) ? 0 : 1;
      return [{ vocabId, own, mistake, seen: lastSeen(vocabId) ?? -Infinity, tie: random() }];
    })
    .sort((a, b) => a.mistake - b.mistake || a.seen - b.seen || a.tie - b.tie);
}

// 2 in 3 of the words going well that have a typed question.
function wordsToType(
  words: { vocabId: string; own: TypeBank }[],
  isGoingWell: (vocabId: string) => boolean,
  random: () => number,
) {
  const able = words
    .filter(({ vocabId, own }) => isGoingWell(vocabId) && FILL_IN_TYPES.some((t) => own.has(t)))
    .map(({ vocabId }) => vocabId);
  return new Set(shuffle(able, random).slice(0, Math.round((able.length * 2) / 3)));
}

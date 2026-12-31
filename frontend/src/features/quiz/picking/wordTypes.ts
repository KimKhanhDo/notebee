import { CHOICE_TYPES, FILL_IN_TYPES } from "../../../constants/questionTypes";
import { mustExist } from "../../../lib/mustExist";
import type { Question, QuestionType, QuizMode } from "../../../types";
import { isTyped } from "../modes";
import { sortTypes, type Rank } from "./history";
import { shuffled } from "./shuffle";

// A word's types still to ask, with the questions of each.
export type TypeBank = Map<QuestionType, Question[]>;

// The group of each of a word's first questions, in order.
export function groupOrder(kind: QuizMode, goingWell: boolean): QuestionType[][] {
  if (kind === "MULTIPLE_CHOICE") return [CHOICE_TYPES, CHOICE_TYPES, CHOICE_TYPES];
  if (kind === "FILL_IN") return [FILL_IN_TYPES, FILL_IN_TYPES];
  if (goingWell) return [FILL_IN_TYPES, CHOICE_TYPES, FILL_IN_TYPES];
  return [CHOICE_TYPES, CHOICE_TYPES, FILL_IN_TYPES];
}

export function bankByWord(vocabIds: string[], questions: Question[], kind: QuizMode) {
  const kindTypes = groupOrder(kind, false).flat();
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

// Takes the questions of one run off the words' banks, a type at a time.
export function questionTaker(rank: Rank, random: () => number) {
  const used = new Map<QuestionType, number>();
  return (vocabId: string, own: TypeBank, group: QuestionType[]): Question | undefined => {
    const types = group.filter((t) => own.has(t));
    if (types.length === 0) return undefined;
    const type = sortTypes(vocabId, types, rank, used, random)[0];
    // A bank can hold several questions of a type: any one will do.
    const question = shuffled(mustExist(own.get(type)), random)[0];
    own.delete(type);
    used.set(type, (used.get(type) ?? 0) + 1);
    return question;
  };
}

export function byWord(questions: Question[]) {
  const words = new Map<string, Question[]>();
  for (const q of questions) words.set(q.vocabId, [...(words.get(q.vocabId) ?? []), q]);
  return words;
}

// About a new or missed word, the typed questions come last. Each word keeps its places in the run.
export function typedLast(run: Question[], isGoingWell: (vocabId: string) => boolean): Question[] {
  const words = byWord(run);
  for (const [vocabId, own] of words)
    if (!isGoingWell(vocabId)) own.sort((a, b) => Number(isTyped(a)) - Number(isTyped(b)));
  return run.map((q) => mustExist(words.get(q.vocabId)?.shift()));
}

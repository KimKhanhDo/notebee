import type { Attempt, QuestionType } from "../../../types";

// By word and question type, so that history survives a word being edited and its questions made again.
export type AnswerRecord = Pick<Attempt, "vocabId" | "questionType" | "correct" | "answeredAt">;

// Lower is asked first.
export const WRONG = 0;
const NEVER = 1;
const RIGHT = 2;

export type Rank = (vocabId: string, type: QuestionType) => number;

const historyKey = (vocabId: string, type: QuestionType) => `${vocabId}|${type}`;

// Times are compared as instants, since stored times may carry different offsets ("Z", "+11:00").
export function readHistory(attempts: AnswerRecord[]) {
  const latest = new Map<string, { correct: boolean; at: number }>();
  const lastSeen = new Map<string, number>();
  for (const a of attempts) {
    const key = historyKey(a.vocabId, a.questionType);
    const at = Date.parse(a.answeredAt);
    if (at > (latest.get(key)?.at ?? -Infinity)) latest.set(key, { correct: a.correct, at });
    if (at > (lastSeen.get(a.vocabId) ?? -Infinity)) lastSeen.set(a.vocabId, at);
  }
  const rank: Rank = (vocabId, type) => {
    const a = latest.get(historyKey(vocabId, type));
    return !a ? NEVER : a.correct ? RIGHT : WRONG;
  };
  return { rank, lastSeen };
}

// Last answer wrong first, then never answered, least used in this run, random.
export function sortTypes(
  vocabId: string,
  types: QuestionType[],
  rank: Rank,
  used: Map<QuestionType, number>,
  random: () => number,
): QuestionType[] {
  return types
    .map((t) => ({ t, rank: rank(vocabId, t), uses: used.get(t) ?? 0, tie: random() }))
    .sort((a, b) => a.rank - b.rank || a.uses - b.uses || a.tie - b.tie)
    .map(({ t }) => t);
}

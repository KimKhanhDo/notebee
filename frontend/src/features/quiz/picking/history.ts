import type { Attempt, QuestionType } from "../../../types";

// By word and question type, so that history survives a word being edited and its questions made again.
export type AnswerRecord = Pick<Attempt, "vocabId" | "questionType" | "correct" | "answeredAt">;

// Lower is asked first.
const WRONG = 0;
const NEVER = 1;
const RIGHT = 2;

export type Rank = (vocabId: string, type: QuestionType) => number;

const historyKey = (vocabId: string, type: QuestionType) => `${vocabId}|${type}`;

type Latest = Map<string, { correct: boolean; at: number }>;

// Times are compared as instants, since stored times may carry different offsets ("Z", "+11:00").
function keepLatest(latest: Latest, key: string, { correct, answeredAt }: AnswerRecord) {
  const at = Date.parse(answeredAt);
  if (at > (latest.get(key)?.at ?? -Infinity)) latest.set(key, { correct, at });
}

export function readHistory(attempts: AnswerRecord[]) {
  const ofType: Latest = new Map();
  const ofWord: Latest = new Map();
  for (const a of attempts) {
    keepLatest(ofType, historyKey(a.vocabId, a.questionType), a);
    keepLatest(ofWord, a.vocabId, a);
  }
  const rank: Rank = (vocabId, type) => {
    const a = ofType.get(historyKey(vocabId, type));
    return !a ? NEVER : a.correct ? RIGHT : WRONG;
  };
  return {
    rank,
    lastSeen: (vocabId: string) => ofWord.get(vocabId)?.at,
    isGoingWell: (vocabId: string) => ofWord.get(vocabId)?.correct === true,
    isMissed: (vocabId: string) => ofWord.get(vocabId)?.correct === false,
  };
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

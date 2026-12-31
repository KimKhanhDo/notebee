import { mustExist } from "../../../lib/mustExist";
import type { Question, QuestionType, QuizMode } from "../../../types";
import { readHistory, type AnswerRecord } from "./history";
import { shuffle } from "./shuffle";
import { spreadOut } from "./spreadOut";
import { bankByWord, groupOrder, questionTaker, typedLast, type TypeBank } from "./wordTypes";

const RUN_SIZE = 30; // questions

export interface PickInput {
  vocabIds: string[]; // the lesson's words
  questions: Question[]; // the lesson's question bank, stale ones included
  attempts: AnswerRecord[]; // this learner's past answers; answers on words not in vocabIds are ignored
  kind: QuizMode;
  random?: () => number; // in [0, 1); Math.random by default
}

export function pickQuestions({ vocabIds, questions, attempts, kind, random = Math.random }: PickInput): Question[] {
  const { rank, isGoingWell, isMissed } = readHistory(attempts);
  const words = [...bankByWord(vocabIds, questions, kind)].map(([vocabId, own]) => ({
    vocabId,
    own,
    groups: groupsItCanFill(own, groupOrder(kind, isGoingWell(vocabId))),
  }));
  const counts = questionsPerWord(words, isMissed, random);
  const take = questionTaker(rank, random);
  const picked = shuffle(words, random).flatMap(({ vocabId, own, groups }) =>
    groups.slice(0, counts.get(vocabId)).map((group) => mustExist(take(vocabId, own, group))),
  );
  return typedLast(spreadOut(picked, random), isGoingWell);
}

// A group is left out when the word has no type of it left for that place.
function groupsItCanFill(own: TypeBank, order: QuestionType[][]) {
  return order.filter((group, i) => {
    const before = order.slice(0, i).filter((g) => g === group).length;
    return group.filter((t) => own.has(t)).length > before;
  });
}

// Every word 1, then a second and a third while the run is short of RUN_SIZE.
function questionsPerWord(
  words: { vocabId: string; groups: unknown[] }[],
  isMissed: (vocabId: string) => boolean,
  random: () => number,
) {
  const missedFirst = shuffle([...words], random).sort(
    (a, b) => Number(isMissed(b.vocabId)) - Number(isMissed(a.vocabId)),
  );
  const counts = new Map(words.map((w) => [w.vocabId, 1]));
  let total = words.length;
  for (let nth = 2; nth <= 3; nth++)
    for (const { vocabId, groups } of missedFirst) {
      if (total >= RUN_SIZE || groups.length < nth) continue;
      counts.set(vocabId, nth);
      total++;
    }
  return counts;
}

import type { Question, RunAnswer, VocabEntry } from "../../../types";

export interface BackLink {
  to: string;
  label: string;
}

export type RunWord = VocabEntry & { lessonTitle?: string }; // the lesson's title is there in a review

export interface AnswerState {
  userAnswer: string; // the option tapped or the text typed
  correct: boolean;
  save: "saving" | "saved" | "failed";
}

export type Answers = Record<string, AnswerState>; // by question id

export const cardId = (questionId: string) => `question-${questionId}`;

export const answersFrom = (runAnswers: RunAnswer[]): Answers =>
  Object.fromEntries(
    runAnswers.map((a) => [a.questionId, { userAnswer: a.userAnswer, correct: a.correct, save: "saved" }]),
  );

export function nextToAnswer(questions: Question[], answers: Answers, afterId: string): Question | undefined {
  const at = questions.findIndex((q) => q.id === afterId);
  return [...questions.slice(at + 1), ...questions.slice(0, at)].find((q) => !answers[q.id]);
}

export const mistakesOf = (questions: Question[], answers: Record<string, { correct: boolean }>) =>
  questions.filter((q) => answers[q.id] && !answers[q.id].correct);

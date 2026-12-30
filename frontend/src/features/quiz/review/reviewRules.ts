import type { LessonSummary, QuizMode, ReviewChoice, ReviewWordCounts, StartReviewRequest } from "../../../types";

export const readyLessons = (lessons: LessonSummary[]) => lessons.filter((l) => l.status === "READY");

export const isAvailable = (choice: ReviewChoice, counts: ReviewWordCounts, lessons: LessonSummary[]) =>
  choice === "PICKED_LESSONS" ? lessons.length > 0 : counts[choice] > 0;

export const openingChoice = (counts: ReviewWordCounts): ReviewChoice =>
  counts.MY_MISTAKES > 0 ? "MY_MISTAKES" : "EVERYTHING_STUDIED";

// Words with a fresh question, as the server counts the other choices.
const reviewableWords = (lesson: LessonSummary) => lesson.vocabCount - lesson.staleVocabCount;

export function canStart(
  choice: ReviewChoice,
  counts: ReviewWordCounts,
  lessons: LessonSummary[],
  tickedIds: string[],
) {
  if (!isAvailable(choice, counts, lessons)) return false;
  if (choice !== "PICKED_LESSONS") return true;
  return lessons.some((l) => tickedIds.includes(l.id) && reviewableWords(l) > 0);
}

export const hasAnsweredNothing = (counts: ReviewWordCounts) => counts.EVERYTHING_STUDIED === 0;

export const reviewRequest = (choice: ReviewChoice, mode: QuizMode, tickedIds: string[]): StartReviewRequest =>
  choice === "PICKED_LESSONS" ? { choice, mode, lessonIds: [...tickedIds].sort() } : { choice, mode };

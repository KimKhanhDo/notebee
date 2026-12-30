import type { VocabEntry } from "./lesson";
import type { QuizMode, QuizRun } from "./quiz";

export type ReviewChoice = "MY_MISTAKES" | "EVERYTHING_STUDIED" | "THIS_WEEK" | "PICKED_LESSONS";

export type ReviewWordCounts = Record<Exclude<ReviewChoice, "PICKED_LESSONS">, number>;

export interface StartReviewRequest {
  choice: ReviewChoice;
  mode: QuizMode;
  lessonIds?: string[];
}

export interface ReviewWord extends VocabEntry {
  lessonTitle: string;
}

export interface ReviewRun extends QuizRun {
  vocab: ReviewWord[];
}

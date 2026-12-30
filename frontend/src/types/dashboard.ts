import type { LessonSummary } from "./lesson";

export interface Dashboard {
  streak: number;
  studiedLessons: number;
  learnedWords: number; // words whose latest 2 answers are right
  mistakeListSize: number;
  mistakeWords: MistakeWord[];
  continueLesson?: ContinueLesson;
  answersPerDay: DayAnswers[];
  totalAnswers: number;
}

export interface ContinueLesson extends LessonSummary {
  sessionId: string;
  answeredCount: number;
  questionCount: number;
}

export interface MistakeWord {
  vocabId: string;
  term: string;
}

export interface DayAnswers {
  date: string;
  answers: number;
}

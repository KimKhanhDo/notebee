import { DAY_MS } from "../constants/time";
import { MISTAKES_REVIEW_SIZE, pickReviewQuestions, REVIEW_SIZE } from "../features/quiz/picking/pickReviewQuestions";
import { mistakeList } from "../lib/progress";
import type { Question, QuizMode, ReviewChoice, ReviewWord, ReviewWordCounts, VocabEntry } from "../types";
import { visibleLessons } from "./access";
import type { MockDb, StoredLesson } from "./db";

const WEEK_MS = 7 * DAY_MS;

function reviewable(db: MockDb, userId: string): StoredLesson[] {
  return visibleLessons(db, userId).filter((l) => l.status === "READY");
}

function wordsWithQuestions(db: MockDb, lessons: StoredLesson[]): VocabEntry[] {
  const fresh = new Set(db.questions.filter((q) => !q.stale).map((q) => q.vocabId));
  return lessons.flatMap((l) => l.vocab).filter((v) => fresh.has(v.id));
}

const myAnswers = (db: MockDb, userId: string) => db.attempts.filter((a) => a.userId === userId);

export function reviewWordIds(
  db: MockDb,
  userId: string,
  choice: ReviewChoice,
  lessonIds: string[] = [],
  nowMs = Date.now(),
): string[] {
  const answers = myAnswers(db, userId);
  const lessons = reviewable(db, userId);
  const words = wordsWithQuestions(db, lessons);
  const ids = (vs: VocabEntry[]) => vs.map((v) => v.id);
  switch (choice) {
    case "MY_MISTAKES": {
      const list = mistakeList(answers);
      return ids(words.filter((v) => list.has(v.id)));
    }
    case "EVERYTHING_STUDIED": {
      const answered = new Set(answers.map((a) => a.vocabId));
      return ids(words.filter((v) => answered.has(v.id)));
    }
    case "THIS_WEEK": {
      const recent = new Set(answers.filter((a) => nowMs - Date.parse(a.answeredAt) <= WEEK_MS).map((a) => a.vocabId));
      return ids(
        wordsWithQuestions(
          db,
          lessons.filter((l) => l.vocab.some((v) => recent.has(v.id))),
        ),
      );
    }
    case "PICKED_LESSONS": {
      const picked = new Set(lessonIds);
      return ids(
        wordsWithQuestions(
          db,
          lessons.filter((l) => picked.has(l.id)),
        ),
      );
    }
  }
}

export function reviewWordCounts(db: MockDb, userId: string): ReviewWordCounts {
  const count = (choice: ReviewChoice) => reviewWordIds(db, userId, choice).length;
  return {
    MY_MISTAKES: count("MY_MISTAKES"),
    EVERYTHING_STUDIED: count("EVERYTHING_STUDIED"),
    THIS_WEEK: count("THIS_WEEK"),
  };
}

export function drawReview(
  db: MockDb,
  userId: string,
  choice: ReviewChoice,
  mode: QuizMode,
  lessonIds?: string[],
): { questions: Question[]; vocab: ReviewWord[] } {
  const vocabIds = reviewWordIds(db, userId, choice, lessonIds);
  const chosen = new Set(vocabIds);
  const answers = myAnswers(db, userId);
  const questions = pickReviewQuestions({
    vocabIds,
    mistakeIds: [...mistakeList(answers)],
    questions: db.questions.filter((q) => chosen.has(q.vocabId)),
    attempts: answers.filter((a) => chosen.has(a.vocabId)),
    kind: mode,
    size: choice === "MY_MISTAKES" ? MISTAKES_REVIEW_SIZE : REVIEW_SIZE,
  });
  const inRun = new Set(questions.map((q) => q.vocabId));
  const vocab = db.lessons.flatMap((l) =>
    l.vocab.filter((v) => inRun.has(v.id)).map((v) => ({ ...v, lessonTitle: l.title })),
  );
  return { questions, vocab };
}

export const isReviewChoice = (s: unknown): s is ReviewChoice =>
  s === "MY_MISTAKES" || s === "EVERYTHING_STUDIED" || s === "THIS_WEEK" || s === "PICKED_LESSONS";

// Review (S6) in the mock API: which words each choice holds for a learner, and drawing a run.
// Results are private: only the learner's own answers and runs are read.
import { DAY_MS } from "../constants/time";
import { MISTAKES_REVIEW_SIZE, pickReviewQuestions, REVIEW_SIZE } from "../features/quiz/select";
import { mistakeList } from "../lib/progress";
import type { Question, QuizMode, ReviewChoice, ReviewWord, ReviewWordCounts, VocabEntry } from "../types";
import type { MockDb, StoredLesson } from "./db";

const WEEK_MS = 7 * DAY_MS;

// The words a review can ask about: those of the READY lessons the learner can see (every lesson
// until sharing comes, after P6) with at least one fresh question. So a choice never counts a word
// it cannot ask, and answers on deleted words are left out.
function reviewable(db: MockDb): StoredLesson[] {
  return db.lessons.filter((l) => l.status === "READY");
}

function wordsWithQuestions(db: MockDb, lessons: StoredLesson[]): VocabEntry[] {
  const fresh = new Set(db.questions.filter((q) => !q.stale).map((q) => q.vocabId));
  return lessons.flatMap((l) => l.vocab).filter((v) => fresh.has(v.id));
}

const myAnswers = (db: MockDb, userId: string) => db.attempts.filter((a) => a.userId === userId);

// The word ids a choice holds. PICKED_LESSONS uses the ticked READY lessons.
export function reviewWordIds(
  db: MockDb,
  userId: string,
  choice: ReviewChoice,
  lessonIds: string[] = [],
  nowMs = Date.now(),
): string[] {
  const answers = myAnswers(db, userId);
  const lessons = reviewable(db);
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
      // Lessons with a word the learner answered during the last 7 days, in a lesson quiz or a review.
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

// Draws a review run with the question selection function, and the words it is about.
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

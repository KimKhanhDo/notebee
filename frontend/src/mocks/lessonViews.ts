import { finishingAnswer } from "../lib/progress";
import type { Attempt, Lesson, LessonSummary, QuizSession } from "../types";
import { type MockDb, type StoredLesson, vocabNeedingQuestions } from "./db";

export function latestSession(
  db: MockDb,
  lesson: StoredLesson,
  userId: string,
): { session: QuizSession; attempts: Attempt[] } | undefined {
  const sessionIds = new Set(
    db.sessions.filter((s) => s.lessonId === lesson.id && s.userId === userId).map((s) => s.id),
  );
  const attempts = db.attempts.filter((a) => sessionIds.has(a.sessionId));
  if (attempts.length === 0) return undefined;
  const latest = attempts.reduce((a, b) => (b.answeredAt > a.answeredAt ? b : a));
  const session = db.sessions.find((s) => s.id === latest.sessionId)!;
  return { session, attempts: attempts.filter((a) => a.sessionId === session.id) };
}

function lastScorePercent(db: MockDb, lesson: StoredLesson, userId: string): number | undefined {
  const latest = latestSession(db, lesson, userId);
  if (!latest) return undefined;
  return Math.round((100 * latest.attempts.filter((a) => a.correct).length) / latest.attempts.length);
}

function lastSessionFinished(db: MockDb, lesson: StoredLesson, userId: string): boolean | undefined {
  const latest = latestSession(db, lesson, userId);
  if (!latest) return undefined;
  return finishingAnswer(latest.attempts, latest.session.questionCount) !== undefined;
}

// The owner's first name, on someone else's lesson only.
const sharedBy = (db: MockDb, lesson: StoredLesson, userId: string) =>
  lesson.ownerId === userId ? undefined : db.people.find((p) => p.id === lesson.ownerId)!.firstName;

export function toLesson(db: MockDb, lesson: StoredLesson, userId: string): Lesson {
  const { ownerId, openedWith: _openedWith, deleted: _deleted, shareToken, ...rest } = lesson;
  const mine = ownerId === userId;
  return {
    ...rest,
    staleVocabIds: vocabNeedingQuestions(db, lesson),
    canEdit: mine,
    shareToken: mine ? shareToken : undefined,
    sharedBy: sharedBy(db, lesson, userId),
  };
}

export function toSummary(db: MockDb, lesson: StoredLesson, userId: string): LessonSummary {
  return {
    id: lesson.id,
    title: lesson.title,
    description: lesson.description,
    level: lesson.level,
    topics: lesson.topics,
    series: lesson.series,
    status: lesson.status,
    vocabCount: lesson.vocab.length,
    lastScorePercent: lastScorePercent(db, lesson, userId),
    lastSessionFinished: lastSessionFinished(db, lesson, userId),
    staleVocabCount: vocabNeedingQuestions(db, lesson).length,
    sharingOn: lesson.ownerId === userId && lesson.shareToken !== undefined,
    sharedBy: sharedBy(db, lesson, userId),
    createdAt: lesson.createdAt,
  };
}

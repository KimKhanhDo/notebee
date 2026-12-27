// The dashboard (S5) in the mock API: the signed-in learner's own numbers, from their own runs
// and answers only. Days follow the time zone the request names.
import { answersPerDay, finishingAnswer, learnedWords, streak } from "../lib/progress";
import type { ContinueLesson, Dashboard, MistakeWord } from "../types";
import { latestSession, toSummary, type MockDb, type StoredLesson } from "./db";
import { reviewWordCounts, reviewWordIds } from "./review";

// A quiz run of a lesson with every question answered (each question counted once).
function hasFinishedRun(db: MockDb, lesson: StoredLesson, userId: string): boolean {
  return db.sessions
    .filter((s) => s.lessonId === lesson.id && s.userId === userId)
    .some(
      (s) =>
        finishingAnswer(
          db.attempts.filter((a) => a.sessionId === s.id),
          s.questionCount,
        ) !== undefined,
    );
}

// The lesson whose latest quiz run is unfinished, the most recently answered one first. Only a
// READY lesson, since S4 can run no quiz while its questions are being made or after they failed.
function lessonToContinue(db: MockDb, userId: string): ContinueLesson | undefined {
  let best:
    { lesson: StoredLesson; sessionId: string; at: string; answeredCount: number; questionCount: number } | undefined;
  for (const lesson of db.lessons) {
    if (lesson.status !== "READY") continue;
    const latest = latestSession(db, lesson, userId);
    if (!latest) continue;
    const answered = new Set(latest.attempts.map((a) => a.questionId));
    if (answered.size >= latest.session.questionCount) continue;
    const at = latest.attempts.reduce((t, a) => (a.answeredAt > t ? a.answeredAt : t), "");
    if (!best || at > best.at)
      best = {
        lesson,
        sessionId: latest.session.id,
        at,
        answeredCount: answered.size,
        questionCount: latest.session.questionCount,
      };
  }
  if (!best) return undefined;
  const { lesson, sessionId, answeredCount, questionCount } = best;
  return { ...toSummary(db, lesson, userId), sessionId, answeredCount, questionCount };
}

const MISTAKE_WORDS_SHOWN = 5;

// Up to 5 words of the mistake list (as S6 "My mistakes" holds it), the most recently answered wrong first.
function mistakeWords(db: MockDb, userId: string): MistakeWord[] {
  const lastWrong = new Map<string, string>();
  for (const a of db.attempts)
    if (a.userId === userId && !a.correct && a.answeredAt > (lastWrong.get(a.vocabId) ?? ""))
      lastWrong.set(a.vocabId, a.answeredAt);
  const words = new Map(db.lessons.flatMap((l) => l.vocab).map((v) => [v.id, v.term]));
  return reviewWordIds(db, userId, "MY_MISTAKES")
    .sort((a, b) => (lastWrong.get(b) ?? "").localeCompare(lastWrong.get(a) ?? ""))
    .slice(0, MISTAKE_WORDS_SHOWN)
    .map((vocabId) => ({ vocabId, term: words.get(vocabId)! }));
}

// The answers that finished the learner's quiz runs, lesson quizzes and reviews alike.
function finishes(db: MockDb, userId: string) {
  return db.sessions
    .filter((s) => s.userId === userId)
    .map((s) =>
      finishingAnswer(
        db.attempts.filter((a) => a.sessionId === s.id),
        s.questionCount,
      ),
    )
    .filter((a) => a !== undefined);
}

export function dashboard(db: MockDb, userId: string, timeZone: string, nowMs = Date.now()): Dashboard {
  const answers = db.attempts.filter((a) => a.userId === userId);
  const words = new Set(db.lessons.flatMap((l) => l.vocab.map((v) => v.id))); // answers on deleted words are left out
  return {
    streak: streak(finishes(db, userId), timeZone, nowMs),
    studiedLessons: db.lessons.filter((l) => hasFinishedRun(db, l, userId)).length,
    learnedWords: [...learnedWords(answers)].filter((id) => words.has(id)).length,
    mistakeListSize: reviewWordCounts(db, userId).MY_MISTAKES,
    mistakeWords: mistakeWords(db, userId),
    continueLesson: lessonToContinue(db, userId),
    answersPerDay: answersPerDay(answers, timeZone, nowMs),
    totalAnswers: answers.length,
  };
}

// An IANA time zone the runtime knows.
export function isTimeZone(s: string | null): s is string {
  if (!s) return false;
  try {
    new Intl.DateTimeFormat("en", { timeZone: s });
    return true;
  } catch {
    return false;
  }
}

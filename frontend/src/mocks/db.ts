import type { Attempt, Lesson, LessonSummary, Question, QuizSession, SignedInPerson, Topic } from "../types";
import { finishingAnswer } from "../lib/progress";
import { fixtures, type MockLessonFile } from "./fixtures";
import { DAY_MS } from "../constants/time";

export const KIM = "user_kim";
export const FRIEND = "user_friend";
export const STRANGER = "user_stranger";

export interface MockPerson extends SignedInPerson {
  invited: boolean;
}

const PEOPLE: MockPerson[] = [
  { id: KIM, name: "Kim", canAddLessons: true, invited: true },
  { id: FRIEND, name: "Friend", canAddLessons: false, invited: true },
  { id: STRANGER, name: "Stranger", canAddLessons: false, invited: false },
];

export type StoredLesson = Omit<Lesson, "staleVocabIds" | "canEdit"> & { ownerId: string };

export type StoredSession = QuizSession;

export interface MockDb {
  people: MockPerson[];
  signedInId?: string;
  lessons: StoredLesson[];
  questions: Question[];
  sessions: StoredSession[];
  attempts: Attempt[];
}

// Fixtures use +11:00 and now() writes UTC: in one form, timestamps sort as strings.
const copyInUtc = <T>(value: T): T =>
  JSON.parse(JSON.stringify(value), (key, v) =>
    key.endsWith("At") && typeof v === "string" ? new Date(v).toISOString() : v,
  );

export function createDb(files: MockLessonFile[] = fixtures): MockDb {
  const copy = copyInUtc(files);
  return {
    people: PEOPLE.map((p) => ({ ...p })),
    signedInId: KIM,
    lessons: copy.map((f) => ({ ...f.lesson, ownerId: KIM })),
    questions: copy.flatMap((f) => f.questions),
    sessions: copy.flatMap((f) => f.sessions),
    attempts: copy.flatMap((f) => f.attempts),
  };
}

const dayNumber = (ms: number, timeZone: string) =>
  Date.parse(new Date(ms).toLocaleDateString("en-CA", { timeZone })) / DAY_MS;

// A daylight-saving change can move a time by an hour: keep fixture times well away from midnight.
export function moveDatesToToday(
  db: MockDb,
  nowMs = Date.now(),
  timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone,
): void {
  const latest = db.attempts.reduce((t, a) => (a.answeredAt > t ? a.answeredAt : t), "");
  if (!latest) return;
  const shift = (dayNumber(nowMs, timeZone) - dayNumber(Date.parse(latest), timeZone)) * DAY_MS;
  const move = (value: unknown): void => {
    if (Array.isArray(value)) value.forEach(move);
    else if (value && typeof value === "object")
      for (const [key, v] of Object.entries(value)) {
        if (key.endsWith("At") && typeof v === "string")
          (value as Record<string, unknown>)[key] = new Date(Date.parse(v) + shift).toISOString();
        else move(v);
      }
  };
  move([db.lessons, db.questions, db.sessions, db.attempts]);
}

let counter = 0;
export function newId(prefix: string): string {
  counter += 1;
  return `${prefix}_mock_${Date.now().toString(36)}_${counter}`;
}

export const now = () => new Date().toISOString();

export function signedIn(db: MockDb): MockPerson | undefined {
  const person = db.people.find((p) => p.id === db.signedInId);
  return person?.invited ? person : undefined;
}

export function findLesson(db: MockDb, id: string): StoredLesson | undefined {
  return db.lessons.find((l) => l.id === id);
}

export function findVocabOwner(db: MockDb, vocabId: string): StoredLesson | undefined {
  return db.lessons.find((l) => l.vocab.some((v) => v.id === vocabId));
}

export function vocabNeedingQuestions(db: MockDb, lesson: StoredLesson): string[] {
  const fresh = new Set(db.questions.filter((q) => !q.stale).map((q) => q.vocabId));
  return lesson.vocab.filter((v) => !fresh.has(v.id)).map((v) => v.id);
}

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

export function lastScorePercent(db: MockDb, lesson: StoredLesson, userId: string): number | undefined {
  const latest = latestSession(db, lesson, userId);
  if (!latest) return undefined;
  return Math.round((100 * latest.attempts.filter((a) => a.correct).length) / latest.attempts.length);
}

export function lastSessionFinished(db: MockDb, lesson: StoredLesson, userId: string): boolean | undefined {
  const latest = latestSession(db, lesson, userId);
  if (!latest) return undefined;
  return finishingAnswer(latest.attempts, latest.session.questionCount) !== undefined;
}

export function toLesson(db: MockDb, lesson: StoredLesson, userId: string): Lesson {
  const { ownerId, ...rest } = lesson;
  return { ...rest, staleVocabIds: vocabNeedingQuestions(db, lesson), canEdit: ownerId === userId };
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
    createdAt: lesson.createdAt,
  };
}

export function allTopics(db: MockDb, ownerId?: string): Topic[] {
  const byId = new Map<string, Topic>();
  for (const l of db.lessons) if (!ownerId || l.ownerId === ownerId) for (const t of l.topics) byId.set(t.id, t);
  return [...byId.values()];
}

export function resolveTopics(db: MockDb, names: string[], ownerId: string): Topic[] {
  const existing = allTopics(db, ownerId);
  const seen = new Set<string>();
  const result: Topic[] = [];
  for (const raw of names) {
    const name = raw.trim();
    const key = name.toLowerCase();
    if (!name || seen.has(key)) continue;
    seen.add(key);
    result.push(existing.find((t) => t.name.toLowerCase() === key) ?? { id: newId("top"), name });
  }
  return result;
}

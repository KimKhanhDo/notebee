import type { Attempt, Lesson, Question, QuizSession, SavedAiKey, SignedInPerson } from "../types";
import { fixtures, type MockLessonFile } from "./fixtures";
import { DAY_MS } from "../constants/time";

export const KIM = "user_kim";
export const FRIEND = "user_friend";
export const NEWCOMER = "user_newcomer";

// The accounts Google knows. The newcomer has none on Notebee until their first sign-in.
export const GOOGLE_ACCOUNTS: SignedInPerson[] = [
  { id: KIM, name: "Do Kim", firstName: "Kim", email: "kim@example.com" },
  { id: FRIEND, name: "Tran Minh", firstName: "Minh", email: "minh@example.com" },
  { id: NEWCOMER, name: "Le An", firstName: "An", email: "an@example.com" },
];

export type StoredLesson = Omit<Lesson, "staleVocabIds" | "canEdit" | "sharedBy"> & {
  ownerId: string;
  openedWith: Record<string, string>; // person id: the share token they opened
  deleted?: boolean;
};

export type StoredSession = QuizSession;

export interface AiUse {
  userId: string;
  kind: "LESSON" | "REMAKE" | "LESSON_TRY" | "CREATE_QUIZ";
  at: string;
}

export interface MockDb {
  people: SignedInPerson[];
  signedInId?: string;
  lessons: StoredLesson[];
  questions: Question[];
  sessions: StoredSession[];
  attempts: Attempt[];
  aiKeys: Record<string, SavedAiKey>; // by person id
  aiUse: AiUse[]; // only what the app's own AI account paid for
}

// Fixtures use +11:00 and now() writes UTC: in one form, timestamps sort as strings.
const copyInUtc = <T>(value: T): T =>
  JSON.parse(JSON.stringify(value), (key, v) =>
    key.endsWith("At") && typeof v === "string" ? new Date(v).toISOString() : v,
  );

export function createDb(files: MockLessonFile[] = fixtures): MockDb {
  const copy = copyInUtc(files);
  return {
    people: GOOGLE_ACCOUNTS.filter((p) => p.id !== NEWCOMER).map((p) => ({ ...p })),
    signedInId: KIM,
    lessons: copy.map((f) => ({ ...f.lesson, ownerId: KIM, openedWith: {} })),
    questions: copy.flatMap((f) => f.questions),
    sessions: copy.flatMap((f) => f.sessions),
    attempts: copy.flatMap((f) => f.attempts),
    aiKeys: {},
    aiUse: [],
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

export function signedIn(db: MockDb): SignedInPerson | undefined {
  return db.people.find((p) => p.id === db.signedInId);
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

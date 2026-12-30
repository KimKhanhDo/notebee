import type { Question } from "../types";
import { type MockDb, newId, now, type StoredSession } from "./db";

export function startRun(
  db: MockDb,
  run: Pick<StoredSession, "userId" | "lessonId" | "mode">,
  questions: Question[],
): StoredSession {
  const session: StoredSession = {
    ...run,
    id: newId("ses"),
    questionCount: questions.length,
    questionIds: questions.map((q) => q.id),
    startedAt: now(),
  };
  db.sessions.push(session);
  return session;
}

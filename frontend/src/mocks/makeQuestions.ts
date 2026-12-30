import { delay } from "msw";
import { type MockDb, now, type StoredLesson, vocabNeedingQuestions } from "./db";
import { mockQuestionsFor } from "./generate";
import type { HandlerOptions } from "./handlers/context";

export async function makeQuestions(
  db: MockDb,
  lesson: StoredLesson,
  { quizDelayMs = 1200, quizFails = false }: HandlerOptions,
): Promise<string[] | undefined> {
  if (lesson.status !== "READY") lesson.status = "GENERATING_QUIZ";
  await delay(quizDelayMs);
  if (quizFails) {
    if (lesson.status !== "READY") {
      lesson.status = "FAILED";
      lesson.updatedAt = now();
    }
    return undefined;
  }
  const ids = vocabNeedingQuestions(db, lesson);
  const idSet = new Set(ids);
  db.questions = db.questions.filter((q) => !idSet.has(q.vocabId));
  for (const v of lesson.vocab) if (idSet.has(v.id)) db.questions.push(...mockQuestionsFor(v, lesson));
  lesson.status = "READY";
  lesson.updatedAt = now();
  return ids;
}

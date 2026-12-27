// Mock data for MSW (P2). Each JSON file holds one lesson with its question bank, quiz runs (sessions) and attempts.
// Check the content with: node scripts/check-mocks.mjs
import type { Attempt, Question, QuizSession } from "../types";
import type { StoredLesson } from "./db";
import garden from "./data/lesson-a-garden-for-all-ages.json";
import faces from "./data/lesson-faces-in-everyday-things.json";
import phrasalVerbs from "./data/lesson-everyday-phrasal-verbs.json";

export interface MockLessonFile {
  lesson: Omit<StoredLesson, "ownerId">; // createDb makes Kim the owner
  questions: Question[];
  sessions: QuizSession[];
  attempts: Attempt[];
}

// JSON imports widen literal types ("READY" becomes string), so a cast is needed.
// The shapes were checked separately with tsc when the mocks were created.
export const fixtures = [garden, faces, phrasalVerbs] as unknown as MockLessonFile[];

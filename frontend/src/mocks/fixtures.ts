import type { Attempt, Question, QuizSession } from "../types";
import type { StoredLesson } from "./db";
import garden from "./data/lesson-a-garden-for-all-ages.json";
import faces from "./data/lesson-faces-in-everyday-things.json";
import phrasalVerbs from "./data/lesson-everyday-phrasal-verbs.json";

export interface MockLessonFile {
  lesson: Omit<StoredLesson, "ownerId" | "openedWith">;
  questions: Question[];
  sessions: QuizSession[];
  attempts: Attempt[];
}

// JSON imports widen "READY" to string, so a cast is needed.
export const fixtures = [garden, faces, phrasalVerbs] as unknown as MockLessonFile[];

import type { MockDb, MockPerson, StoredLesson } from "../db";

export interface HandlerOptions {
  notesDelayMs?: number;
  quizDelayMs?: number;
  quizFails?: boolean;
  linkFails?: boolean;
  googleAccount?: string;
}

export interface MockContext {
  db: MockDb;
  base: string;
  options: HandlerOptions;
  me: () => MockPerson;
  owns: (lesson: StoredLesson) => boolean;
}

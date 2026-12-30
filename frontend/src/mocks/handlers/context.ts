import type { SignedInPerson } from "../../types";
import type { MockDb } from "../db";

export interface HandlerOptions {
  notesDelayMs?: number;
  quizDelayMs?: number;
  quizFails?: boolean;
  linkFails?: boolean;
  budgetUsedUp?: boolean;
  aiKeyStopped?: boolean;
  googleAccount?: string; // a person id
}

export interface MockContext {
  db: MockDb;
  base: string;
  options: HandlerOptions;
  me: () => SignedInPerson;
}

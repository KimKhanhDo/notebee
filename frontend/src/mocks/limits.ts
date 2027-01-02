import { FREE_LESSONS_PER_DAY, REMAKES_PER_DAY, TRIES_PER_DAY } from "../constants/limits";
import { dayOf } from "../lib/progress";
import type { AiUsage, ErrorCode } from "../types";
import { type AiUse, type MockDb, now } from "./db";
import { error } from "./handlers/answers";
import type { HandlerOptions } from "./handlers/context";

const PER_DAY: Record<AiUse["kind"], number> = {
  LESSON: FREE_LESSONS_PER_DAY,
  REMAKE: REMAKES_PER_DAY,
  LESSON_TRY: TRIES_PER_DAY,
  CREATE_QUIZ: TRIES_PER_DAY,
};

const TOO_MANY_TRIES: [ErrorCode, string] = [
  "NO_TRIES_LEFT",
  "You have tried too many times today. Come back tomorrow.",
];
const NONE_LEFT: Record<AiUse["kind"], [ErrorCode, string]> = {
  LESSON: ["NO_FREE_LESSONS_LEFT", "You have used today's 2 free lessons. Come back tomorrow to add more."],
  REMAKE: ["NO_REMAKES_LEFT", "You have made new questions 10 times today. Come back tomorrow to make more."],
  LESSON_TRY: TOO_MANY_TRIES,
  CREATE_QUIZ: TOO_MANY_TRIES,
};

function leftToday(db: MockDb, userId: string, kind: AiUse["kind"], timeZone: string): number {
  const today = dayOf(Date.now(), timeZone);
  const used = db.aiUse.filter((u) => u.userId === userId && u.kind === kind && dayOf(u.at, timeZone) === today);
  return Math.max(0, PER_DAY[kind] - used.length);
}

export function aiUsage(db: MockDb, userId: string, timeZone: string, { budgetUsedUp }: HandlerOptions): AiUsage {
  return {
    aiKey: db.aiKeys[userId],
    freeLessonsPerDay: FREE_LESSONS_PER_DAY,
    freeLessonsLeft: leftToday(db, userId, "LESSON", timeZone),
    remakesPerDay: REMAKES_PER_DAY,
    remakesLeft: leftToday(db, userId, "REMAKE", timeZone),
    monthlyBudgetUsedUp: !!budgetUsedUp,
  };
}

// For a call that reaches the AI: a saved key keeps whether it worked.
export function recordKeyUse(db: MockDb, userId: string, { aiKeyStopped }: HandlerOptions): void {
  const key = db.aiKeys[userId];
  if (key) key.works = !aiKeyStopped;
}

// Why the AI may not be called, if so.
export function aiRefusal(
  db: MockDb,
  userId: string,
  { budgetUsedUp, aiKeyStopped }: HandlerOptions,
  { kind, timeZone }: { kind: "LESSON" | "REMAKE" | "CREATE_QUIZ"; timeZone: string },
): Response | undefined {
  if (db.aiKeys[userId])
    return aiKeyStopped ? error("AI_KEY_NOT_WORKING", "Your AI key does not work any more.") : undefined;
  // "Create quiz" finishes a lesson already under way, which the budget does not stop.
  if (budgetUsedUp && kind !== "CREATE_QUIZ")
    return error("MONTHLY_BUDGET_USED_UP", "Free lessons are paused until next month.");
  const kinds: AiUse["kind"][] = kind === "LESSON" ? ["LESSON", "LESSON_TRY"] : [kind];
  const usedUp = kinds.find((k) => leftToday(db, userId, k, timeZone) === 0);
  return usedUp && error(...NONE_LEFT[usedUp]);
}

export function recordAiUse(db: MockDb, userId: string, kind: AiUse["kind"]): void {
  if (!db.aiKeys[userId]) db.aiUse.push({ userId, kind, at: now() });
}

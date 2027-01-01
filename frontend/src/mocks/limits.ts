import { FREE_LESSONS_PER_DAY, REMAKES_PER_DAY } from "../constants/limits";
import { dayOf } from "../lib/progress";
import type { AiUsage } from "../types";
import { type AiUse, type MockDb, now } from "./db";
import { error } from "./handlers/answers";
import type { HandlerOptions } from "./handlers/context";

function leftToday(db: MockDb, userId: string, kind: AiUse["kind"], timeZone: string): number {
  const today = dayOf(Date.now(), timeZone);
  const used = db.aiUse.filter((u) => u.userId === userId && u.kind === kind && dayOf(u.at, timeZone) === today);
  const perDay = kind === "LESSON" ? FREE_LESSONS_PER_DAY : REMAKES_PER_DAY;
  return Math.max(0, perDay - used.length);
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

// Why the AI may not be called, if so. No `counted`: the work finishes a lesson that was already counted.
export function aiRefusal(
  db: MockDb,
  userId: string,
  { budgetUsedUp, aiKeyStopped }: HandlerOptions,
  counted?: { kind: AiUse["kind"]; timeZone: string },
): Response | undefined {
  if (db.aiKeys[userId])
    return aiKeyStopped ? error("AI_KEY_NOT_WORKING", "Your AI key does not work any more.") : undefined;
  if (!counted) return undefined;
  if (budgetUsedUp) return error("MONTHLY_BUDGET_USED_UP", "Free lessons are paused until next month.");
  if (leftToday(db, userId, counted.kind, counted.timeZone) > 0) return undefined;
  if (counted.kind === "REMAKE")
    return error("NO_REMAKES_LEFT", "You have made new questions 10 times today. Come back tomorrow to make more.");
  return error("NO_FREE_LESSONS_LEFT", "You have used today's 2 free lessons. Come back tomorrow to add more.");
}

export function recordAiUse(db: MockDb, userId: string, kind: AiUse["kind"]): void {
  if (!db.aiKeys[userId]) db.aiUse.push({ userId, kind, at: now() });
}

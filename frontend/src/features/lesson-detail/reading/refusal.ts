import { ApiError } from "../../../api/http";
import { isKeyRefused } from "../../../api/queries";
import type { AiUsage, ErrorCode } from "../../../types";

export type Refusal = "KEY" | "BUDGET" | "LIMIT";

const REFUSALS: Partial<Record<ErrorCode, Refusal>> = {
  AI_KEY_NOT_WORKING: "KEY",
  MONTHLY_BUDGET_USED_UP: "BUDGET",
  NO_REMAKES_LEFT: "LIMIT",
};

// What the call was refused for, if it is one of the three reasons.
const refusalIn = (error: Error | null) => (error instanceof ApiError && error.code ? REFUSALS[error.code] : undefined);

// Why new questions cannot be made, if "Try again" cannot get past it. The usage decides as soon as
// it is known, because what the last call was refused for may no longer be true.
export function refusalOf(error: Error | null, usage: AiUsage | undefined): Refusal | undefined {
  if (!usage) return refusalIn(error);
  // With no refused call, a key that did not work keeps "Try again": the one way for it to work again.
  if (usage.aiKey) return isKeyRefused(error) && !usage.aiKey.works ? "KEY" : undefined;
  if (usage.monthlyBudgetUsedUp) return "BUDGET";
  return usage.remakesLeft === 0 ? "LIMIT" : undefined;
}

const noTriesLeft = (error: Error | null) => error instanceof ApiError && error.code === "NO_TRIES_LEFT";

export type FirstRefusal = "KEY" | "TRIES";

// The first quiz has reasons of its own: the key, and today's tries at "Create quiz". The quiz made
// right after "Create lesson" fails with no error here, so then the saved key alone says it.
export function firstQuizRefusal(error: Error | null, usage: AiUsage | undefined): FirstRefusal | undefined {
  if (usage?.aiKey) return !usage.aiKey.works && (!error || isKeyRefused(error)) ? "KEY" : undefined;
  if (!usage && isKeyRefused(error)) return "KEY";
  return noTriesLeft(error) ? "TRIES" : undefined;
}

export const isRefusal = (error: Error | null) => !!refusalIn(error) || noTriesLeft(error);

// The error to repeat in its own words. A refusal is not one: it is a reason above, or no longer true.
export const otherErrorIn = (error: Error | null) => (isRefusal(error) ? null : error);

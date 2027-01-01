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
export const refusalIn = (error: Error | null) =>
  error instanceof ApiError && error.code ? REFUSALS[error.code] : undefined;

// Why new questions cannot be made, if "Try again" cannot get past it. The usage decides as soon as
// it is known, because what the last call was refused for may no longer be true.
export function refusalOf(error: Error | null, usage: AiUsage | undefined): Refusal | undefined {
  if (!usage) return refusalIn(error);
  // With no refused call, a key that did not work keeps "Try again": the one way for it to work again.
  if (usage.aiKey) return isKeyRefused(error) && !usage.aiKey.works ? "KEY" : undefined;
  if (usage.monthlyBudgetUsedUp) return "BUDGET";
  return usage.remakesLeft === 0 ? "LIMIT" : undefined;
}

// For the first quiz only the key is a reason. The quiz made right after "Create lesson" fails with
// no error here, so then the saved key alone says it.
export function firstQuizKeyRefused(error: Error | null, usage: AiUsage | undefined): boolean {
  if (!usage) return isKeyRefused(error);
  return usage.aiKey?.works === false && (!error || isKeyRefused(error));
}

// The error to repeat in its own words. A refusal is not one: it is a reason above, or no longer true.
export const otherErrorIn = (error: Error | null) => (refusalIn(error) ? null : error);

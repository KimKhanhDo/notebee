import { ApiError } from "../../../api/http";
import { isKeyRefused } from "../../../api/queries";
import type { AiUsage } from "../../../types";

export type Refusal = "KEY" | "BUDGET" | "LIMIT";

// Why new questions cannot be made, if it is for a reason that "Try again" cannot get past.
// A key only counts once a call is refused: "Try again" is the one way for it to work again.
export function refusalOf(error: Error | null, usage: AiUsage | undefined): Refusal | undefined {
  if (isKeyRefused(error)) return "KEY";
  if (usage?.aiKey) return undefined;
  const code = error instanceof ApiError ? error.code : undefined;
  if (usage?.monthlyBudgetUsedUp || code === "MONTHLY_BUDGET_USED_UP") return "BUDGET";
  if (usage?.remakesLeft === 0 || code === "NO_REMAKES_LEFT") return "LIMIT";
  return undefined;
}

import { describe, expect, it } from "vitest";
import { ApiError } from "../../../api/http";
import { HTTP_STATUS } from "../../../constants/http";
import type { AiUsage, ErrorCode } from "../../../types";
import { firstQuizKeyRefused, refusalOf } from "./refusal";

const usage: AiUsage = {
  freeLessonsPerDay: 2,
  freeLessonsLeft: 2,
  remakesPerDay: 10,
  remakesLeft: 1,
  monthlyBudgetUsedUp: false,
};
const noneLeft = { ...usage, remakesLeft: 0 };
const budgetUsedUp = { ...usage, monthlyBudgetUsedUp: true };
const ownKey = (works: boolean): AiUsage => ({
  ...usage,
  aiKey: { provider: "ANTHROPIC", maskedKey: "sk-ant-...1234", works },
});
const refused = (code: ErrorCode) => new ApiError(HTTP_STATUS.TOO_MANY_REQUESTS, "Refused.", code);

describe("refusalOf", () => {
  it("names the limit and the budget from the usage alone, the budget first (S3-AC23)", () => {
    expect(refusalOf(null, usage)).toBeUndefined();
    expect(refusalOf(null, noneLeft)).toBe("LIMIT");
    expect(refusalOf(null, budgetUsedUp)).toBe("BUDGET");
    expect(refusalOf(null, { ...noneLeft, monthlyBudgetUsedUp: true })).toBe("BUDGET");
    // No longer true since the call was refused.
    expect(refusalOf(refused("NO_REMAKES_LEFT"), usage)).toBeUndefined();
    expect(refusalOf(refused("MONTHLY_BUDGET_USED_UP"), usage)).toBeUndefined();
    expect(refusalOf(refused("AI_KEY_NOT_WORKING"), usage)).toBeUndefined(); // the key was removed
  });

  it("with an own key, names only a key that was refused and still does not work (S3-AC23)", () => {
    expect(refusalOf(refused("AI_KEY_NOT_WORKING"), ownKey(false))).toBe("KEY");
    expect(refusalOf(refused("AI_KEY_NOT_WORKING"), ownKey(true))).toBeUndefined(); // replaced since
    expect(refusalOf(null, ownKey(false))).toBeUndefined(); // "Try again" is how it works again
    const stopped = { ...ownKey(true), remakesLeft: 0, monthlyBudgetUsedUp: true };
    expect(refusalOf(refused("NO_REMAKES_LEFT"), stopped)).toBeUndefined();
  });

  it("goes by the error of the last call while the usage is not known (S3-AC23)", () => {
    expect(refusalOf(refused("AI_KEY_NOT_WORKING"), undefined)).toBe("KEY");
    expect(refusalOf(refused("MONTHLY_BUDGET_USED_UP"), undefined)).toBe("BUDGET");
    expect(refusalOf(refused("NO_REMAKES_LEFT"), undefined)).toBe("LIMIT");
    expect(refusalOf(refused("AI_FAILED"), undefined)).toBeUndefined();
    expect(refusalOf(null, undefined)).toBeUndefined();
  });
});

describe("firstQuizKeyRefused", () => {
  const keyError = refused("AI_KEY_NOT_WORKING");

  it("goes by the saved key, unless the last call failed for another reason (S3-AC23)", () => {
    expect(firstQuizKeyRefused(null, ownKey(false))).toBe(true);
    expect(firstQuizKeyRefused(keyError, ownKey(false))).toBe(true);
    expect(firstQuizKeyRefused(refused("AI_FAILED"), ownKey(false))).toBe(false);
    expect(firstQuizKeyRefused(keyError, ownKey(true))).toBe(false);
    expect(firstQuizKeyRefused(keyError, usage)).toBe(false);
    expect(firstQuizKeyRefused(null, ownKey(true))).toBe(false);
  });

  it("goes by the error of the last call while the usage is not known (S3-AC23)", () => {
    expect(firstQuizKeyRefused(keyError, undefined)).toBe(true);
    expect(firstQuizKeyRefused(refused("AI_FAILED"), undefined)).toBe(false);
    expect(firstQuizKeyRefused(null, undefined)).toBe(false);
  });
});

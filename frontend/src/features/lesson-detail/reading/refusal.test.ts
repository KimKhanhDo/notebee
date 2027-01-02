import { describe, expect, it } from "vitest";
import { ApiError } from "../../../api/http";
import { HTTP_STATUS } from "../../../constants/http";
import type { AiUsage, ErrorCode } from "../../../types";
import { firstQuizRefusal, refusalOf } from "./refusal";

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

describe("firstQuizRefusal", () => {
  const keyError = refused("AI_KEY_NOT_WORKING");
  const triesError = refused("NO_TRIES_LEFT");

  it("names the key by what is saved, unless the last call failed for another reason (S3-AC23)", () => {
    expect(firstQuizRefusal(null, ownKey(false))).toBe("KEY");
    expect(firstQuizRefusal(keyError, ownKey(false))).toBe("KEY");
    expect(firstQuizRefusal(refused("AI_FAILED"), ownKey(false))).toBeUndefined();
    expect(firstQuizRefusal(keyError, ownKey(true))).toBeUndefined();
    expect(firstQuizRefusal(keyError, usage)).toBeUndefined();
    expect(firstQuizRefusal(null, ownKey(true))).toBeUndefined();
  });

  it("names today's tries after a call refused for them, without an own key (S3-AC34)", () => {
    expect(firstQuizRefusal(triesError, usage)).toBe("TRIES");
    expect(firstQuizRefusal(triesError, ownKey(true))).toBeUndefined();
    expect(firstQuizRefusal(triesError, ownKey(false))).toBeUndefined();
    expect(firstQuizRefusal(null, usage)).toBeUndefined();
  });

  it("goes by the error of the last call while the usage is not known (S3-AC23, S3-AC34)", () => {
    expect(firstQuizRefusal(keyError, undefined)).toBe("KEY");
    expect(firstQuizRefusal(triesError, undefined)).toBe("TRIES");
    expect(firstQuizRefusal(refused("AI_FAILED"), undefined)).toBeUndefined();
    expect(firstQuizRefusal(null, undefined)).toBeUndefined();
  });
});

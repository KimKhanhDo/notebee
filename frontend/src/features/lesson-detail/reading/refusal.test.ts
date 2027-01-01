import { describe, expect, it } from "vitest";
import { ApiError } from "../../../api/http";
import { HTTP_STATUS } from "../../../constants/http";
import type { AiUsage, ErrorCode } from "../../../types";
import { refusalOf } from "./refusal";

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
  it("names the reason the last call was refused for (S3-AC23)", () => {
    expect(refusalOf(refused("AI_KEY_NOT_WORKING"), ownKey(true))).toBe("KEY");
    expect(refusalOf(refused("MONTHLY_BUDGET_USED_UP"), usage)).toBe("BUDGET");
    expect(refusalOf(refused("NO_REMAKES_LEFT"), usage)).toBe("LIMIT");
    expect(refusalOf(refused("AI_FAILED"), usage)).toBeUndefined();
  });

  it("knows the limit and the budget before any call, the budget first (S3-AC23)", () => {
    expect(refusalOf(null, usage)).toBeUndefined();
    expect(refusalOf(null, undefined)).toBeUndefined();
    expect(refusalOf(null, noneLeft)).toBe("LIMIT");
    expect(refusalOf(null, budgetUsedUp)).toBe("BUDGET");
    expect(refusalOf(null, { ...noneLeft, monthlyBudgetUsedUp: true })).toBe("BUDGET");
  });

  it("stops nobody with an own key before a call, not even a key that did not work last time", () => {
    const stopped = { ...ownKey(true), remakesLeft: 0, monthlyBudgetUsedUp: true };
    expect(refusalOf(null, stopped)).toBeUndefined();
    expect(refusalOf(refused("NO_REMAKES_LEFT"), stopped)).toBeUndefined(); // the key was added since
    expect(refusalOf(null, ownKey(false))).toBeUndefined();
  });
});

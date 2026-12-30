import { describe, expect, it } from "vitest";
import { formatTime } from "./audio";

describe("formatTime", () => {
  it("shows minutes and seconds", () => {
    expect(formatTime(0)).toBe("0:00");
    expect(formatTime(124.7)).toBe("2:04");
    expect(formatTime(372)).toBe("6:12");
  });

  it("shows hours past an hour", () => {
    expect(formatTime(3725)).toBe("1:02:05");
  });

  it("shows -:-- while the length is unknown", () => {
    expect(formatTime(Number.NaN)).toBe("-:--");
    expect(formatTime(Number.POSITIVE_INFINITY)).toBe("-:--");
  });
});

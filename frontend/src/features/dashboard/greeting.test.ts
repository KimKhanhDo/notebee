// The S5 heading (screens.md, S5-AC9): a greeting by the time of day on the learner's clock.
import { describe, expect, it } from "vitest";
import { greeting } from "./greeting";

const at = (hours: number, minutes = 0) => new Date(2026, 11, 11, hours, minutes);

describe("greeting", () => {
  it("says good morning from 5:00 to 11:59", () => {
    expect(greeting(at(5), "Kim")).toBe("Good morning, Kim");
    expect(greeting(at(11, 59), "Kim")).toBe("Good morning, Kim");
  });

  it("says good afternoon from 12:00 to 17:59", () => {
    expect(greeting(at(12), "Kim")).toBe("Good afternoon, Kim");
    expect(greeting(at(17, 59), "Kim")).toBe("Good afternoon, Kim");
  });

  it("says good evening from 18:00 to 4:59", () => {
    expect(greeting(at(18), "Kim")).toBe("Good evening, Kim");
    expect(greeting(at(0), "Kim")).toBe("Good evening, Kim");
    expect(greeting(at(4, 59), "Kim")).toBe("Good evening, Kim");
  });

  it("uses only the first name, and none when it is not known yet", () => {
    expect(greeting(at(9), "  Kim Khanh Do ")).toBe("Good morning, Kim");
    expect(greeting(at(9), undefined)).toBe("Good morning");
    expect(greeting(at(9), "")).toBe("Good morning");
  });
});

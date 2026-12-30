import { describe, expect, it } from "vitest";
import { notInQuiz } from "./words";

describe("notInQuiz", () => {
  it("names 3 words or fewer and counts more", () => {
    expect(notInQuiz(["fill a void"])).toBe('"fill a void" is not in the quiz yet.');
    expect(notInQuiz(["retired", "fill a void"])).toBe('"retired" and "fill a void" are not in the quiz yet.');
    expect(notInQuiz(["a", "b", "c"])).toBe('"a", "b" and "c" are not in the quiz yet.');
    expect(notInQuiz(["a", "b", "c", "d"])).toBe("4 words are not in the quiz yet.");
    expect(notInQuiz([], 1)).toBe("1 word is not in the quiz yet."); // a word with no name to hand
    expect(notInQuiz(["a"], 2)).toBe("2 words are not in the quiz yet.");
  });
});

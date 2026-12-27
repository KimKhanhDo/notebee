import { describe, expect, it } from "vitest";
import { activePart } from "./jump";
import { notInQuiz, wordCount } from "./words";

const LINE = 100;

describe("activePart", () => {
  it("is nothing before any part reaches the line", () => {
    expect(activePart([{ id: "summary", top: 400 }], LINE, false)).toBeUndefined();
  });

  it("is the lowest part whose top has passed the line", () => {
    const parts = [
      { id: "summary", top: -900 },
      { id: "transcript", top: -200 },
      { id: "vocabulary", top: 300 },
    ];
    expect(activePart(parts, LINE, false)).toBe("transcript");
  });

  it("picks the first of two parts side by side, or the one just jumped to", () => {
    const parts = [
      { id: "vocabulary", top: -800 },
      { id: "grammar", top: 60 },
      { id: "tips", top: 60 },
    ];
    expect(activePart(parts, LINE, false)).toBe("grammar");
    expect(activePart(parts, LINE, false, "tips")).toBe("tips");
  });

  it("is the part just jumped to while its top is on screen above the line, even with a short part", () => {
    const parts = [
      { id: "summary", top: 20 }, // a short part, just jumped to
      { id: "transcript", top: 80 }, // the next part has passed the line too
      { id: "vocabulary", top: 900 },
    ];
    expect(activePart(parts, LINE, false, "summary")).toBe("summary");
    expect(activePart(parts, LINE, false)).toBe("transcript");
    const later = [
      { id: "summary", top: -300 }, // scrolled on: the jump no longer counts
      { id: "transcript", top: 40 },
      { id: "vocabulary", top: 600 },
    ];
    expect(activePart(later, LINE, false, "summary")).toBe("transcript");
  });

  it("at the bottom of the page is the part just jumped to when it is on screen, else the last", () => {
    const parts = [
      { id: "vocabulary", top: -800 },
      { id: "grammar", top: 300 },
      { id: "tips", top: 300 },
    ];
    expect(activePart(parts, LINE, true)).toBe("tips");
    expect(activePart(parts, LINE, true, "grammar")).toBe("grammar");
    expect(activePart(parts, LINE, true, "vocabulary")).toBe("tips"); // scrolled away from it since
  });
});

describe("wordCount", () => {
  it("says word or words", () => {
    expect(wordCount(1)).toBe("1 word");
    expect(wordCount(3)).toBe("3 words");
  });
});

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

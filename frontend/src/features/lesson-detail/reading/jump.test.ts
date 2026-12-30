import { describe, expect, it } from "vitest";
import { activePart } from "./jump";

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
      { id: "summary", top: 20 },
      { id: "transcript", top: 80 }, // past the line too
      { id: "vocabulary", top: 900 },
    ];
    expect(activePart(parts, LINE, false, "summary")).toBe("summary");
    expect(activePart(parts, LINE, false)).toBe("transcript");
    const later = [
      { id: "summary", top: -300 },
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
    expect(activePart(parts, LINE, true, "vocabulary")).toBe("tips");
  });
});

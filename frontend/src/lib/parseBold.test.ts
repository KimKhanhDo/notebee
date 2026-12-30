import { describe, expect, it } from "vitest";
import { parseBold } from "./parseBold";

describe("parseBold", () => {
  it("splits plain and bold parts", () => {
    expect(parseBold("I **join in** and **retire**.")).toEqual([
      { text: "I ", bold: false },
      { text: "join in", bold: true },
      { text: " and ", bold: false },
      { text: "retire", bold: true },
      { text: ".", bold: false },
    ]);
  });

  it("merges words that are bold back to back", () => {
    expect(parseBold("**perceives** **illusions**")).toEqual([
      { text: "perceives", bold: true },
      { text: " ", bold: false },
      { text: "illusions", bold: true },
    ]);
  });

  it("keeps a lone ** as plain text", () => {
    expect(parseBold("a ** b")).toEqual([{ text: "a ** b", bold: false }]);
    expect(parseBold("")).toEqual([]);
  });
});

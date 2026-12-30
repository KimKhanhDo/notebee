import { describe, expect, it } from "vitest";
import { nextTab } from "./nextTab";

describe("nextTab", () => {
  it("moves one tab with the left and right arrows, going round at the ends", () => {
    expect(nextTab("ArrowRight", 0, 3)).toBe(1);
    expect(nextTab("ArrowLeft", 2, 3)).toBe(1);
    expect(nextTab("ArrowRight", 2, 3)).toBe(0);
    expect(nextTab("ArrowLeft", 0, 3)).toBe(2);
  });

  it("goes to the first tab with Home and to the last with End", () => {
    expect(nextTab("Home", 1, 3)).toBe(0);
    expect(nextTab("End", 1, 3)).toBe(2);
  });

  it("is nothing for any other key, Up and Down included", () => {
    expect(nextTab("Enter", 1, 3)).toBeUndefined();
    expect(nextTab("ArrowUp", 1, 3)).toBeUndefined();
    expect(nextTab("ArrowDown", 1, 3)).toBeUndefined();
  });
});

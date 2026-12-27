import { describe, expect, it } from "vitest";
import { PAGE_SIZE, pageButtons, pageOf, pageFromParams } from "./pages";

describe("pageOf (S1-AC13)", () => {
  it("cuts the list into pages of 8", () => {
    expect(PAGE_SIZE).toBe(8);
    expect(pageOf(47, 1)).toEqual({ page: 1, pageCount: 6, start: 0, end: 8 });
    expect(pageOf(47, 6)).toEqual({ page: 6, pageCount: 6, start: 40, end: 47 });
  });

  it("keeps the page inside the list", () => {
    expect(pageOf(47, 9).page).toBe(6);
    expect(pageOf(47, 0).page).toBe(1);
  });

  it("has one page for an empty list", () => {
    expect(pageOf(0, 3)).toEqual({ page: 1, pageCount: 1, start: 0, end: 0 });
  });
});

describe("pageButtons", () => {
  it("shows every page when there are few", () => {
    expect(pageButtons(2, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(pageButtons(1, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it("shows the first pages, a gap and the last near the start", () => {
    expect(pageButtons(1, 12)).toEqual([1, 2, 3, "gap", 12]);
  });

  it("shows the pages around the current one in the middle", () => {
    expect(pageButtons(6, 12)).toEqual([1, "gap", 5, 6, 7, "gap", 12]);
  });

  it("shows the last pages near the end", () => {
    expect(pageButtons(12, 12)).toEqual([1, "gap", 10, 11, 12]);
  });

  it("never puts a gap in place of a single page", () => {
    expect(pageButtons(3, 12)).toEqual([1, 2, 3, 4, "gap", 12]);
    expect(pageButtons(4, 12)).toEqual([1, 2, 3, 4, 5, "gap", 12]);
  });
});

describe("pageFromParams", () => {
  it("reads ?page= and falls back to 1", () => {
    expect(pageFromParams(new URLSearchParams("page=3"))).toBe(3);
    expect(pageFromParams(new URLSearchParams(""))).toBe(1);
    expect(pageFromParams(new URLSearchParams("page=abc"))).toBe(1);
    expect(pageFromParams(new URLSearchParams("page=-2"))).toBe(1);
  });
});

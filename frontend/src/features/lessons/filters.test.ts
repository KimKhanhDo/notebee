import { describe, expect, it } from "vitest";
import { countChosen, filtersFromParams, filtersToParams, hasFilters } from "./filters";

const params = (s: string) => new URLSearchParams(s);

describe("filtersFromParams", () => {
  it("reads every filter from the URL", () => {
    expect(filtersFromParams(params("q=faces&level=HARD&topic=Science&series=The+Reading+Room"))).toEqual({
      q: "faces",
      level: "HARD",
      topic: "Science",
      series: "The Reading Room",
    });
  });

  it("reads the level in any case, like topic and series", () => {
    expect(filtersFromParams(params("level=easy"))).toEqual({ level: "EASY" });
  });

  it("reads whose lessons in any case, and drops an unknown value", () => {
    expect(filtersFromParams(params("whose=mine"))).toEqual({ whose: "MINE" });
    expect(filtersFromParams(params("whose=Shared_With_Me"))).toEqual({ whose: "SHARED_WITH_ME" });
    expect(filtersFromParams(params("whose=ALL"))).toEqual({});
  });

  it("drops empty values and unknown levels", () => {
    expect(filtersFromParams(params("q=%20%20&level=SUPER&topic="))).toEqual({});
  });

  it("trims values, so 'faces' and 'faces ' are the same search", () => {
    expect(filtersFromParams(params("q=faces%20&topic=%20Science%20&series=%20"))).toEqual({
      q: "faces",
      topic: "Science",
    });
  });
});

describe("filtersToParams", () => {
  it("writes only the filters that are set", () => {
    expect(filtersToParams({ q: "faces", level: "EASY", topic: undefined }).toString()).toBe("q=faces&level=EASY");
  });

  it("writes whose lessons after the search and before the level", () => {
    const f = { series: "S", topic: "T", level: "EASY" as const, whose: "MINE" as const, q: "faces" };
    expect(filtersToParams(f).toString()).toBe("q=faces&whose=MINE&level=EASY&topic=T&series=S");
  });

  it("round-trips through the URL", () => {
    const f = { q: "run late", level: "MEDIUM" as const, topic: "Daily life", series: "6 Minute English" };
    expect(filtersFromParams(filtersToParams(f))).toEqual(f);
  });
});

describe("hasFilters", () => {
  it("is false when nothing is set", () => {
    expect(hasFilters({})).toBe(false);
    expect(hasFilters({ level: "EASY" })).toBe(true);
  });
});

describe("countChosen", () => {
  it("counts whose lessons with the other filters, not the search", () => {
    expect(countChosen({ q: "faces", whose: "MINE", level: "EASY" })).toBe(2);
  });
});

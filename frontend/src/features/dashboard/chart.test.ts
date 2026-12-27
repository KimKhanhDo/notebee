// The S5 chart of answers on each of the last 7 days.
import { describe, expect, it } from "vitest";
import { chartBars } from "./chart";

const week = (counts: number[]) => counts.map((answers, i) => ({ date: `2026-12-0${i + 1}`, answers })); // 1 Dec (a Tuesday) to 7 Dec

describe("chartBars", () => {
  it("labels each day with its weekday, and the last one Today", () => {
    expect(chartBars(week([0, 0, 0, 0, 0, 0, 0])).map((b) => b.label)).toEqual([
      "Tue",
      "Wed",
      "Thu",
      "Fri",
      "Sat",
      "Sun",
      "Today",
    ]);
  });

  it("sizes each bar against the busiest day, and every bar 0 when there are no answers", () => {
    expect(chartBars(week([0, 5, 10, 0, 0, 0, 1])).map((b) => b.percent)).toEqual([0, 50, 100, 0, 0, 0, 10]);
    expect(chartBars(week([0, 0, 0, 0, 0, 0, 0])).map((b) => b.percent)).toEqual([0, 0, 0, 0, 0, 0, 0]);
  });
});

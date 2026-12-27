// The S5 chart of answers on each of the last 7 days (screens.md, S5-AC7).
import type { DayAnswers } from "../../types";

export interface Bar {
  date: string;
  label: string; // "Mon", or "Today" for the last day
  answers: number;
  percent: number; // the bar's height against the busiest day
}

export function chartBars(days: DayAnswers[]): Bar[] {
  const most = Math.max(0, ...days.map((d) => d.answers));
  return days.map((d, i) => ({
    date: d.date,
    // The date has no time zone of its own: read it as UTC so the weekday is the date's own.
    label:
      i === days.length - 1
        ? "Today"
        : new Date(`${d.date}T00:00:00Z`).toLocaleDateString("en-AU", { weekday: "short", timeZone: "UTC" }),
    answers: d.answers,
    percent: most === 0 ? 0 : Math.round((100 * d.answers) / most),
  }));
}

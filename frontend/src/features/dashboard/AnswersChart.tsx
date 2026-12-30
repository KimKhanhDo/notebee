import type { DayAnswers } from "../../types";
import { chartBars, type Bar } from "./chart";

export function AnswersChart({ days }: { days: DayAnswers[] }) {
  const bars = chartBars(days);
  return (
    // The chart's name sits centred under the day labels, like a caption; it stays first in the
    // page's order so a screen reader still hears it before the chart.
    <div className="flex flex-col">
      <h3 className="order-1 mt-3 mb-0 text-center text-sm font-semibold text-ink-soft">Answers, last 7 days</h3>
      <ul className="m-0 flex list-none gap-[clamp(6px,2vw,18px)] p-0" aria-label="Answers in the last 7 days">
        {bars.map((b, i) => (
          <Day key={b.date} bar={b} today={i === bars.length - 1} />
        ))}
      </ul>
    </div>
  );
}

function Day({ bar, today }: { bar: Bar; today: boolean }) {
  return (
    <li className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
      {/* The day comes first for screen readers ("Today, 1 answer"); CSS puts it under the bar. */}
      <span className={`order-1 text-[0.75rem] ${today ? "font-extrabold text-ink" : "font-semibold text-ink-soft"}`}>
        {bar.label}
      </span>
      {/* Each day is a column of fixed height: the count rides on top of its bar, so an empty
          day's 0 sits on the baseline. The tallest bar leaves room for its count above it. */}
      <span
        className="flex h-36 w-full max-w-11 flex-col items-center justify-end gap-1 [--count-h:1.25rem]"
        style={{ "--percent": bar.percent }}
      >
        {/* An empty day shows no "0" over its bar (today keeps its number); screen readers still hear it. */}
        <span
          className={`flex-none text-sm leading-(--count-h) font-extrabold tabular-nums ${bar.answers === 0 && !today ? "sr-only" : ""}`}
        >
          {bar.answers}
          <span className="sr-only"> {bar.answers === 1 ? "answer" : "answers"}</span>
        </span>
        <span
          className={`h-[calc((9rem-var(--count-h)-4px)*var(--percent)/100)] min-h-[3px] w-full flex-none rounded-t-[8px] rounded-b-[4px] ${today ? "bg-blue" : "bg-blue-light"}`}
          aria-hidden="true"
        />
      </span>
    </li>
  );
}

// "My progress": the two numbers, and the chart of answers on each of the last 7 days.
import type { DayAnswers } from "../../types";
import { chartBars } from "./chart";
import { DashboardCard } from "./DashboardCard";
import { ProgressInfo } from "./ProgressInfo";

interface Props {
  studiedLessons: number;
  learnedWords: number;
  answersPerDay: DayAnswers[];
}

export function ProgressCard({ studiedLessons, learnedWords, answersPerDay }: Props) {
  const bars = chartBars(answersPerDay);
  return (
    // "relative" holds the (i) card.
    <DashboardCard
      id="dashboard-progress"
      title="My progress"
      aside={<ProgressInfo />}
      className="relative [grid-area:progress]"
    >
      <div className="grid gap-(--gap) sm:grid-cols-[13rem_1fr] sm:items-end">
        {/* On a phone the two numbers sit side by side, above the chart. */}
        <dl className="m-0 grid grid-cols-2 gap-(--gap) sm:block">
          <Stat label="Studied lessons" value={studiedLessons} />
          <Stat label="Learned words" value={learnedWords} />
        </dl>
        {/* The chart's name sits centred under the day labels, like a caption; it stays first in the
            page's order so a screen reader still hears it before the chart. */}
        <div className="flex flex-col">
          <h3 className="order-1 mt-3 mb-0 text-center text-sm font-semibold text-ink-soft">Answers, last 7 days</h3>
          <ul className="m-0 flex list-none gap-[clamp(6px,2vw,18px)] p-0" aria-label="Answers in the last 7 days">
            {bars.map((b, i) => {
              const today = i === bars.length - 1;
              return (
                <li key={b.date} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
                  {/* The day comes first for screen readers ("Today, 1 answer"); CSS puts it under the bar. */}
                  <span
                    className={`order-1 text-[0.75rem] ${today ? "font-extrabold text-ink" : "font-semibold text-ink-soft"}`}
                  >
                    {b.label}
                  </span>
                  {/* Each day is a column of fixed height: the count rides on top of its bar, so an empty
                      day's 0 sits on the baseline. The tallest bar leaves room for its count above it. */}
                  <span
                    className="flex h-36 w-full max-w-11 flex-col items-center justify-end gap-1 [--count-h:1.25rem]"
                    style={{ "--percent": b.percent }}
                  >
                    {/* An empty day shows no "0" over its bar (today keeps its number); screen readers still hear it. */}
                    <span
                      className={`flex-none text-sm leading-(--count-h) font-extrabold tabular-nums ${b.answers === 0 && !today ? "visually-hidden" : ""}`}
                    >
                      {b.answers}
                      <span className="visually-hidden"> {b.answers === 1 ? "answer" : "answers"}</span>
                    </span>
                    <span
                      className={`h-[calc((9rem-var(--count-h)-4px)*var(--percent)/100)] min-h-[3px] w-full flex-none rounded-t-[8px] rounded-b-[4px] ${today ? "bg-blue" : "bg-blue-light"}`}
                      aria-hidden="true"
                    />
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </DashboardCard>
  );
}

// A number over its label, centred. On a wide screen they stack with a line between them, and the last
// one ends on the chart's day labels, so both columns share one bottom line.
function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col-reverse items-center text-center sm:border-b sm:border-rule sm:py-3.5 sm:last:border-b-0 sm:last:pb-0">
      <dt className="text-sm font-semibold text-ink-soft">{label}</dt>
      <dd className="m-0 text-2xl leading-[1.1] font-extrabold tabular-nums">{value}</dd>
    </div>
  );
}

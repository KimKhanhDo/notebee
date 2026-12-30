import type { DayAnswers } from "../../types";
import { AnswersChart } from "./AnswersChart";
import { DashboardCard } from "./DashboardCard";
import { ProgressInfo } from "./ProgressInfo";

interface Props {
  studiedLessons: number;
  learnedWords: number;
  answersPerDay: DayAnswers[];
}

export function ProgressCard({ studiedLessons, learnedWords, answersPerDay }: Props) {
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
        <AnswersChart days={answersPerDay} />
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

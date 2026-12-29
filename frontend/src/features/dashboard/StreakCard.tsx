// The streak: the number of days circled in red pen, on squared paper.
import { DashboardCard } from "./DashboardCard";
import "./dashboard.css";

// The words sit beside the circled number as one unit.
const LINE = "flex items-center py-2 text-xl leading-[1.2]";

export function StreakCard({ streak, isNew }: { streak: number; isNew: boolean }) {
  return (
    <DashboardCard id="dashboard-streak" title="Streak" className="dashboard__streak flex flex-col">
      {streak > 0 ? (
        <p className={`pen my-auto flex-wrap ${LINE}`}>
          <StreakCircle n={streak} />{" "}
          {/* When the words do not fit on one line they break into two even lines next to the number,
              never leaving a lone word under it. */}
          <span className="min-w-0 flex-[1_1_4.5em] text-balance">
            {streak === 1 ? "day in a row!" : "days in a row!"}
          </span>
        </p>
      ) : (
        // At 0 the number still gets its red-pen circle, with the way to start one under it.
        // A new learner gets a grey dashed circle instead: a streak not started, not a bad mark.
        <div className="my-auto">
          {/* "!" because ".pen", outside Tailwind's layers, would win over the grey. */}
          <p className={`pen m-0 flex-nowrap ${LINE}${isNew ? " text-ink-soft!" : ""}`}>
            <StreakCircle n={0} dashed={isNew} />{" "}
            <span className="min-w-0 flex-none text-balance">
              days<span className="visually-hidden">. </span>
            </span>
          </p>
          <p className="mt-1 mb-0 text-sm leading-normal font-semibold text-balance text-ink-soft">
            Finish a quiz today to start {isNew ? "your" : "a new"} streak.
          </p>
        </div>
      )}
    </DashboardCard>
  );
}

// The streak number circled in red pen, like a teacher's mark.
function StreakCircle({ n, dashed = false }: { n: number; dashed?: boolean }) {
  return (
    <span className="relative mr-4.5 mb-2 ml-2.5 inline-block px-3.5 text-3xl leading-[1.1]">
      {n}
      <svg
        className={`absolute -top-1 -left-3 h-[calc(100%+10px)] w-[calc(100%+24px)] fill-none stroke-current stroke-[2.4] [stroke-linecap:round] ${dashed ? "opacity-70 [stroke-dasharray:5_6]" : ""}`}
        viewBox="0 0 100 60"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path d="M8 32C6 10 60 2 88 14c12 8 8 34-26 40C30 60 4 48 10 26" />
      </svg>
    </span>
  );
}

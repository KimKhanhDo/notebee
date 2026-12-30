import { DashboardCard } from "./DashboardCard";

const LINE = "flex items-center py-2 text-xl leading-[1.2]";

export function StreakCard({ streak, isNew }: { streak: number; isNew: boolean }) {
  return (
    <DashboardCard id="dashboard-streak" title="Streak" className="flex flex-col squared">
      {streak > 0 ? (
        <p className={`my-auto flex-wrap pen ${LINE}`}>
          <StreakCircle n={streak} />{" "}
          <span className="min-w-0 flex-[1_1_4.5em] text-balance">
            {streak === 1 ? "day in a row!" : "days in a row!"}
          </span>
        </p>
      ) : (
        <div className="my-auto">
          <p className={`${isNew ? "font-hand text-ink-soft" : "pen"} m-0 flex-nowrap ${LINE}`}>
            <StreakCircle n={0} dashed={isNew} />{" "}
            <span className="min-w-0 flex-none text-balance">
              days<span className="sr-only">. </span>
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

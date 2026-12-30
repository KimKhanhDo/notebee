import { useState } from "react";
import { useDashboard, useMe } from "../../api/queries";
import { LoadError } from "../../components/LoadError";
import { Loading } from "../../components/Loading";
import { ThemeButton } from "../../components/ThemeButton";
import type { Dashboard } from "../../types";
import { ContinueCard } from "./ContinueCard";
import { greeting } from "./greeting";
import { NextUpCard } from "./NextUpCard";
import { ProgressCard } from "./ProgressCard";
import { StreakCard } from "./StreakCard";

export function DashboardPage() {
  const dashboard = useDashboard();
  const me = useMe();
  const [openedAt] = useState(() => new Date()); // the greeting follows the time the page was opened

  return (
    // "data-wide" gives the page more room than the others (Layout.tsx).
    <section data-wide>
      <div className="flex items-center justify-between gap-3">
        <h1 className="mt-0 mb-5 text-xl font-extrabold text-blue-ink">{greeting(openedAt, me.data?.name)}</h1>
        <ThemeButton />
      </div>
      {dashboard.isPending && <Loading shape="dashboard" />}
      {dashboard.isError && (
        <LoadError
          message={`Could not load your progress: ${dashboard.error.message}`}
          onRetry={() => dashboard.refetch()}
        />
      )}
      {dashboard.data && <DashboardView {...dashboard.data} />}
    </section>
  );
}

// screens.md, S5 "Layout".
function DashboardView({
  streak,
  studiedLessons,
  learnedWords,
  mistakeListSize,
  mistakeWords,
  continueLesson,
  answersPerDay,
  totalAnswers,
}: Dashboard) {
  const isNew = totalAnswers === 0;
  return (
    <div className="grid gap-(--gap) [grid-template-areas:'top'_'next'_'progress'] md:[grid-template-areas:'top'_'progress'_'next'] min-[72rem]:grid-cols-[minmax(0,1fr)_20rem] min-[72rem]:[grid-template-areas:'top_next'_'progress_next']">
      <div className="grid gap-(--gap) [grid-area:top] sm:grid-cols-[repeat(auto-fit,minmax(16rem,1fr))] min-[72rem]:grid-cols-[1.35fr_1fr]">
        <ContinueCard lesson={continueLesson} isNew={isNew} />
        <StreakCard streak={streak} isNew={isNew} />
      </div>
      <ProgressCard studiedLessons={studiedLessons} learnedWords={learnedWords} answersPerDay={answersPerDay} />
      <NextUpCard isNew={isNew} mistakeListSize={mistakeListSize} mistakeWords={mistakeWords} />
    </div>
  );
}

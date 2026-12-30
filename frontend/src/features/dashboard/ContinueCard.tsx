// The first block of S5: the lesson to continue. A new learner sees "Start here" instead, and a learner
// with nothing to continue "Welcome back".
import { ButtonLink } from "../../components/Button";
import type { ContinueLesson } from "../../types";
import { DashboardCard } from "./DashboardCard";
import { PAGE_PATHS } from "../../constants/pagePaths";

const CARD = "flex flex-col items-start";
const TITLE = "mt-0 mb-2.5 text-lg leading-tight font-extrabold text-balance";
// The card's foot: it takes the free height above it, so the button sits at the bottom.
const FOOT = "mt-auto w-full";

export function ContinueCard({ lesson, isNew }: { lesson: ContinueLesson | undefined; isNew: boolean }) {
  if (!lesson) {
    return (
      <DashboardCard id="dashboard-start" title={isNew ? "Start here" : "Welcome back"} className={CARD}>
        <p className={TITLE}>{isNew ? "Choose your first lesson" : "Pick your next lesson"}</p>
        <p className="m-0 text-ink-soft">
          {isNew ? "Open a lesson, read its notes, then take the quiz." : "Read its notes, then take the quiz."}
        </p>
        <div className={`${FOOT} flex pt-5`}>
          <ButtonLink to={PAGE_PATHS.lessons} size="medium">
            Lessons
          </ButtonLink>
        </div>
      </DashboardCard>
    );
  }

  const questions = `${lesson.questionCount} ${lesson.questionCount === 1 ? "question" : "questions"}`;
  return (
    <DashboardCard id="dashboard-continue" title="Continue" className={CARD}>
      <p className={TITLE}>{lesson.title}</p>
      {/* Only "In progress": the last score would read as progress beside the bar (screens.md, S5). */}
      <span className="rounded-pill bg-blue-tint px-3 py-1 text-sm font-bold whitespace-nowrap text-blue-ink">
        In progress
      </span>
      <div className={FOOT}>
        <span className="mt-6 mb-3.5 block h-3 w-full overflow-hidden rounded-pill bg-blue-tint" aria-hidden="true">
          <span
            className="block h-full rounded-[inherit] bg-blue"
            style={{ width: `${(100 * lesson.answeredCount) / Math.max(lesson.questionCount, 1)}%` }}
          />
        </span>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
          <p className="m-0 text-sm font-semibold text-ink-soft tabular-nums">
            {lesson.answeredCount} of {questions}
          </p>
          <ButtonLink to={`${PAGE_PATHS.quiz(lesson.id)}?run=${lesson.sessionId}`} size="medium">
            Continue
          </ButtonLink>
        </div>
      </div>
    </DashboardCard>
  );
}

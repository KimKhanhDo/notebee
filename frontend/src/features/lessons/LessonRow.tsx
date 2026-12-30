// One S1 row on the ruled sheet: number in the margin, title and date, the description on
// one line, and the status pill (screens.md, "S1 - Lessons"). The whole row opens the lesson.
import { Link } from "react-router";
import { formatShortDate } from "../../lib/format";
import type { LessonSummary } from "../../types";
import { lessonStatus, type LessonStatusPill } from "./status";
import { PAGE_PATHS } from "../../constants/pagePaths";

// A rule between rows.
const ROW = "border-rule-soft not-first:border-t";

// The status: the same small pill for every state, every one the same width.
const PILL =
  "inline-flex w-[116px] items-center justify-center rounded-pill border py-1.5 text-[0.75rem] leading-[1.2] font-bold whitespace-nowrap tabular-nums";

const PILL_KIND: Record<LessonStatusPill["kind"], string> = {
  none: "border-[color-mix(in_srgb,var(--ink-soft)_45%,var(--paper))] text-ink-soft",
  score: "border-transparent bg-blue-tint text-blue-ink",
  done: "border-transparent bg-blue text-on-blue",
};

export function LessonRow({ lesson, number }: { lesson: LessonSummary; number: number }) {
  const status = lessonStatus(lesson);
  const titleId = `lesson-${lesson.id}`;
  // The link is named by the title; the date, status and description are read after it.
  const id = (part: string) => `lesson-${lesson.id}-${part}`;
  const described = [id("date"), status && id("status"), lesson.description && id("desc")].filter(Boolean).join(" ");
  return (
    <li className={ROW}>
      <article aria-labelledby={titleId}>
        {/* At least one ruled line tall; a row without a description keeps its text at the top. Under the
            pointer the paper stays plain: a blue line under the title fades in, and the number turns
            blue. Focus is a line inside the row; "!" because the ring of ":focus-visible" in theme.css
            would win. */}
        <Link
          className="group relative grid min-h-[calc(var(--row-h)-1px)] grid-cols-[minmax(0,1fr)_auto] content-start items-center gap-x-4 py-5 pr-7 pl-(--text-x) text-inherit no-underline focus-visible:rounded-none focus-visible:shadow-[inset_0_0_0_2px_var(--blue)]! max-md:min-h-0 max-md:grid-cols-[minmax(0,1fr)] max-md:py-3 max-md:pr-4"
          to={PAGE_PATHS.lesson(lesson.id)}
          aria-labelledby={titleId}
          aria-describedby={described}
        >
          <span
            className="absolute top-[22px] left-0 w-(--margin-x) text-center text-sm font-bold text-ink-soft tabular-nums transition-[color] group-hover:text-blue-ink group-focus-visible:text-blue-ink max-md:top-[13px]"
            aria-hidden="true"
          >
            {number}
          </span>
          {/* On a phone: title and date, then the status, then the description. */}
          <div className="min-w-0 max-md:contents">
            <div className="flex min-w-0 items-baseline gap-2.5 max-md:flex-col max-md:gap-0">
              <h2
                id={titleId}
                className="m-0 text-md leading-[1.35] font-extrabold text-blue-ink underline decoration-transparent decoration-2 underline-offset-4 transition-[text-decoration-color] duration-150 group-hover:decoration-blue group-focus-visible:decoration-blue max-md:text-[1.0625rem]"
              >
                {lesson.title}
              </h2>
              <time
                id={id("date")}
                className="text-[0.8125rem] font-bold whitespace-nowrap text-ink-soft tabular-nums"
                dateTime={lesson.createdAt}
              >
                {formatShortDate(lesson.createdAt)}
              </time>
            </div>
            {lesson.description && (
              <span id={id("desc")} className="mt-1 block truncate text-[0.9375rem] text-ink-soft max-md:order-2">
                {lesson.description}
              </span>
            )}
          </div>
          {status && (
            <span className="max-md:order-1 max-md:mt-2">
              <span id={id("status")} className={`${PILL} ${PILL_KIND[status.kind]}`}>
                {status.label}
              </span>
            </span>
          )}
        </Link>
      </article>
    </li>
  );
}

// An empty ruled line, to fill a page that is not full. A phone shows none.
export function BlankRow() {
  return <li className={`${ROW} h-(--row-h) max-md:hidden`} aria-hidden="true" />;
}

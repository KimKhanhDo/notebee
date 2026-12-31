import { Link } from "react-router";
import { Icon } from "../../components/Icon";
import { formatShortDate } from "../../lib/format";
import type { LessonSummary } from "../../types";
import { lessonStatus, type LessonStatusPill } from "./status";
import { PAGE_PATHS } from "../../constants/pagePaths";

const ROW = "border-rule-soft not-first:border-t";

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
  const id = (part: string) => `lesson-${lesson.id}-${part}`;
  const shared = lesson.sharingOn || !!lesson.sharedBy;
  const described = [id("date"), shared && id("shared"), status && id("status"), lesson.description && id("desc")]
    .filter(Boolean)
    .join(" ");
  return (
    <li className={ROW}>
      <article aria-labelledby={titleId}>
        {/* "!": the ring of ":focus-visible" in base.css would win. */}
        <Link
          className="group relative grid min-h-[calc(var(--row-h)-1px)] grid-cols-[minmax(0,1fr)_auto] content-start items-center gap-x-4 py-5 pr-7 pl-(--text-x) text-inherit no-underline focus-visible:rounded-none focus-visible:shadow-[inset_0_0_0_2px_var(--blue)]! max-md:flex max-md:min-h-0 max-md:flex-wrap max-md:gap-x-2 max-md:py-3 max-md:pr-4"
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
          {/* `max-md:contents`: on a phone the date and "Shared by" go under the description, beside the status. */}
          <div className="min-w-0 max-md:contents">
            <div className="flex min-w-0 items-baseline gap-2.5 max-md:contents">
              {/* Inline, so the link icon follows the last word of a long title. */}
              <div className="min-w-0 text-md leading-[1.35] text-balance max-md:w-full max-md:text-[1.0625rem]">
                <h2
                  id={titleId}
                  className="inline font-extrabold text-blue-ink underline decoration-transparent decoration-2 underline-offset-4 transition-[text-decoration-color] duration-150 group-hover:decoration-blue group-focus-visible:decoration-blue"
                >
                  {lesson.title}
                </h2>
                {lesson.sharingOn && (
                  <span id={id("shared")} className="ml-2 inline-block align-[-2px] text-ink-soft [&_svg]:size-4">
                    <Icon name="link" />
                    <span className="sr-only">shared by link</span>
                  </span>
                )}
              </div>
              <time
                id={id("date")}
                className="text-[0.8125rem] font-bold whitespace-nowrap text-ink-soft tabular-nums max-md:order-2 max-md:mt-2"
                dateTime={lesson.createdAt}
              >
                {formatShortDate(lesson.createdAt)}
              </time>
            </div>
            {lesson.sharedBy && (
              <span
                id={id("shared")}
                className="mt-[3px] flex items-center gap-1.5 text-sm font-bold text-blue-ink max-md:order-2 max-md:mt-2 max-md:gap-1 max-md:text-[0.8125rem] [&_svg]:size-3.5"
              >
                <Icon name="link" />
                Shared by {lesson.sharedBy}
              </span>
            )}
            {lesson.description && (
              <span
                id={id("desc")}
                className="mt-1 block truncate text-[0.9375rem] text-ink-soft max-md:order-1 max-md:w-full"
              >
                {lesson.description}
              </span>
            )}
          </div>
          {status && (
            <span className="max-md:order-3 max-md:mt-2 max-md:ml-auto">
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

export function BlankRow() {
  return <li className={`${ROW} h-(--row-h) max-md:hidden`} aria-hidden="true" />;
}

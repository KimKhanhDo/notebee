// One S1 row on the ruled sheet: number in the margin, title and date, the description on
// one line, and the status pill (screens.md, "S1 - Lessons"). The whole row opens the lesson.
import { Link } from "react-router";
import { formatShortDate } from "../../lib/format";
import type { LessonSummary } from "../../types";
import { lessonStatus } from "./status";

export function LessonRow({ lesson, number }: { lesson: LessonSummary; number: number }) {
  const status = lessonStatus(lesson);
  const titleId = `lesson-${lesson.id}`;
  // The link is named by the title; the date, status and description are read after it.
  const id = (part: string) => `lesson-${lesson.id}-${part}`;
  const described = [id("date"), status && id("status"), lesson.description && id("desc")].filter(Boolean).join(" ");
  return (
    <li className="lesson-row">
      <article aria-labelledby={titleId}>
        <Link
          className="lesson-row__link"
          to={`/lessons/${lesson.id}`}
          aria-labelledby={titleId}
          aria-describedby={described}
        >
          <span className="lesson-row__no" aria-hidden="true">
            {number}
          </span>
          <div className="lesson-row__main">
            <div className="lesson-row__line">
              <h2 id={titleId} className="lesson-row__title">
                {lesson.title}
              </h2>
              <time id={id("date")} dateTime={lesson.createdAt}>
                {formatShortDate(lesson.createdAt)}
              </time>
            </div>
            {lesson.description && (
              <span id={id("desc")} className="lesson-row__desc">
                {lesson.description}
              </span>
            )}
          </div>
          {status && (
            <span className="lesson-row__side">
              <span id={id("status")} className={`status-pill status-pill--${status.kind}`}>
                {status.label}
              </span>
            </span>
          )}
        </Link>
      </article>
    </li>
  );
}

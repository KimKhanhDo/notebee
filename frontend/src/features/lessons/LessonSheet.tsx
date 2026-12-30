import { Link } from "react-router";
import type { LessonFilters } from "../../api/client";
import { LoadError } from "../../components/LoadError";
import { Loading } from "../../components/Loading";
import { PAGE_PATHS } from "../../constants/pagePaths";
import type { LessonSummary } from "../../types";
import { BlankRow, LessonRow } from "./LessonRow";
import { NoMatch } from "./NoMatch";
import { PAGE_SIZE, pageOf } from "./pages";
import { Pager } from "./Pager";
import { MARGIN_LINE, NOTE } from "./sheet";

interface Props {
  lessons?: LessonSummary[]; // undefined while there is no list yet
  error: Error | null;
  isOldList: boolean; // the list of an earlier search or filter, shown while the new one loads
  onRetry: () => unknown;
  noMatch: boolean; // an empty list is the search's or filters' doing, not an empty library
  shownFor: LessonFilters; // the search and filters of the list on screen
  page: number;
  onPage: (page: number) => void;
  onClearSearch: () => void;
  canAddLessons: boolean;
}

export function LessonSheet({
  lessons,
  error,
  isOldList,
  onRetry,
  noMatch,
  shownFor,
  page,
  onPage,
  onClearSearch,
  canAddLessons,
}: Props) {
  const list = lessons ?? [];
  const current = pageOf(list.length, page);
  const shown = list.slice(current.start, current.end);

  return (
    // Ruled paper a full page tall even with fewer lessons, so it never jumps when a search or filter changes
    // the number of rows; on a phone only as long as its rows. An old list kept on screen while the new one
    // loads cannot be clicked: it may hold lessons the new search or filter leaves out.
    <div
      className={`relative col-start-1 row-start-1 flex min-h-[calc(8*var(--row-h)-1px+var(--pager-h))] flex-col overflow-clip rounded-(--radius) bg-paper shadow-paper aria-busy:pointer-events-none max-md:min-h-0 max-md:w-full ${MARGIN_LINE} before:pointer-events-none before:z-1`}
      aria-busy={isOldList}
    >
      {!lessons && !error && <Loading shape="rows" />}

      {error && (
        <div className={NOTE}>
          <LoadError look="plain" message={`Could not load lessons: ${error.message}`} onRetry={onRetry} />
        </div>
      )}

      {lessons?.length === 0 &&
        (noMatch ? (
          <NoMatch filters={shownFor} onClearSearch={onClearSearch} />
        ) : (
          <p className={NOTE}>
            No lessons yet.
            {canAddLessons && (
              <>
                {" "}
                <Link to={PAGE_PATHS.addLesson}>Add lesson</Link>
              </>
            )}
          </p>
        ))}

      {list.length > 0 && (
        <>
          <ol className="m-0 list-none p-0" aria-label="Lesson list">
            {shown.map((l, i) => (
              <LessonRow key={l.id} lesson={l} number={current.start + i + 1} />
            ))}
            {Array.from({ length: PAGE_SIZE - shown.length }, (_, i) => (
              <BlankRow key={`blank-${i}`} />
            ))}
          </ol>
          <Pager total={list.length} current={current} onPage={onPage} />
        </>
      )}
    </div>
  );
}

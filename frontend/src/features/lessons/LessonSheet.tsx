import { Link } from "react-router";
import { LoadError } from "../../components/LoadError";
import { Loading } from "../../components/Loading";
import { PAGE_PATHS } from "../../constants/pagePaths";
import { hasFilters } from "./filters";
import { BlankRow, LessonRow } from "./LessonRow";
import { NoMatch } from "./NoMatch";
import { PAGE_SIZE, pageOf } from "./pages";
import { Pager } from "./Pager";
import { MARGIN_LINE, NOTE } from "./sheet";
import type { ShownList } from "./useLessonList";

interface Props {
  shown?: ShownList;
  error: Error | null;
  isOldList: boolean;
  onRetry: () => unknown;
  onPage: (page: number) => void;
  onClearSearch: () => void;
}

export function LessonSheet({ shown, error, isOldList, onRetry, onPage, onClearSearch }: Props) {
  const { lessons, total } = shown?.list ?? { lessons: [], total: 0 };
  const current = pageOf(total, shown?.page ?? 1);

  return (
    // 8 rows, as PAGE_SIZE, so the sheet does not jump when the number of rows changes. An old list
    // cannot be clicked: it may hold lessons the new search or filter leaves out.
    <div
      className={`relative col-start-1 row-start-1 flex min-h-[calc(8*var(--row-h)-1px+var(--pager-h))] flex-col overflow-clip rounded-(--radius) bg-paper shadow-paper aria-busy:pointer-events-none max-md:min-h-0 max-md:w-full ${MARGIN_LINE} before:pointer-events-none before:z-1`}
      aria-busy={isOldList}
    >
      {!shown && !error && <Loading shape="rows" />}

      {error && (
        <div className={NOTE}>
          <LoadError look="plain" message={`Could not load lessons: ${error.message}`} onRetry={onRetry} />
        </div>
      )}

      {shown?.list.total === 0 &&
        (hasFilters(shown.filters) ? (
          <NoMatch filters={shown.filters} onClearSearch={onClearSearch} />
        ) : (
          <p className={NOTE}>
            No lessons yet. <Link to={PAGE_PATHS.addLesson}>Add lesson</Link>
          </p>
        ))}

      {total > 0 && (
        <>
          <ol aria-label="Lesson list">
            {lessons.map((l, i) => (
              <LessonRow key={l.id} lesson={l} number={current.start + i + 1} />
            ))}
            {Array.from({ length: PAGE_SIZE - lessons.length }, (_, i) => (
              <BlankRow key={`blank-${i}`} />
            ))}
          </ol>
          <Pager total={total} current={current} onPage={onPage} />
        </>
      )}
    </div>
  );
}

// S1 Lessons (screens.md, "S1 - Lessons"): a ruled sheet of lesson rows, 8 a page, always as tall
// as 8 rows, with the search and "Add lesson" on top and the filter column on the right.
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { lessonListQuery, useMe } from "../../api/queries";
import { filtersFromParams, filtersToParams, hasFilters, type FiltersChange } from "./filters";
import { LessonFilterColumn } from "./LessonFilters";
import { BlankRow, LessonRow } from "./LessonRow";
import { PAGE_SIZE, pageFromParams, pageOf } from "./pages";
import { Pager } from "./Pager";
import { useSearchText } from "./useSearchText";
import { Loading } from "../../components/Loading";
import { Button } from "../../components/Button";
import { LessonsBar } from "./LessonsBar";
import { NoMatch } from "./NoMatch";
import { NOTE } from "./note";
import { PAGE_PATHS } from "../../constants/pagePaths";
import { QUIZ_CHECK_MS } from "../../constants/time";

const FILTERS_ID = "lesson-filters";

// The red margin line of the sheet, which runs on through the top edge kept on screen.
const MARGIN_LINE =
  "before:absolute before:inset-y-0 before:left-(--margin-x) before:border-l-2 before:border-margin-line before:opacity-70";

export function LessonsPage() {
  const [params, setParams] = useSearchParams();
  const canAddLessons = useMe().data?.canAddLessons ?? false; // S1-AC11
  const filters = useMemo(() => filtersFromParams(params), [params]); // normalised, also the query key
  // A new search or filter starts again on page 1: filtersToParams leaves the page out.
  const setFilters = useCallback<FiltersChange>((next, opts) => setParams(filtersToParams(next), opts), [setParams]);
  const search = useSearchText(filters, setFilters);
  const [filtersOpen, setFiltersOpen] = useState(false); // the phone's "Filters" button
  const top = useRef<HTMLElement>(null);
  const head = useRef<HTMLDivElement>(null);

  // The filter column stays put under the sticky head while the list scrolls: it needs the head's
  // height, which changes with the window and the font size.
  useEffect(() => {
    const el = head.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(() => top.current?.style.setProperty("--head-h", `${el.offsetHeight}px`));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  const lessons = useQuery({
    ...lessonListQuery(filters),
    // Keep the old rows (or the old "No lessons match") on screen until the new list arrives,
    // so changing a filter or the search never flashes "Loading..." or an empty sheet (S1-AC15).
    placeholderData: keepPreviousData,
    // While a lesson's quiz is being made, check again until its row can drop "No quiz yet".
    refetchInterval: (q) => (q.state.data?.some((l) => l.status === "GENERATING_QUIZ") ? QUIZ_CHECK_MS : false),
  });

  const list = lessons.data ?? [];
  const current = pageOf(list.length, pageFromParams(params));
  const goToPage = (page: number) => {
    const next = filtersToParams(filters);
    if (page > 1) next.set("page", String(page));
    setParams(next);
    top.current?.scrollIntoView?.({ block: "start" });
  };
  const shown = list.slice(current.start, current.end);
  // An empty list kept from an older search had a search or filter: a library with no lessons
  // has only one key, so it is never a placeholder.
  const noMatch = hasFilters(filters) || lessons.isPlaceholderData;
  // The search and filters of the list on screen: while a new list loads, the old one (and its
  // "No lessons match" line) stays, so the line names the search it belongs to.
  const [shownFor, setShownFor] = useState(filters);
  if (lessons.isSuccess && !lessons.isPlaceholderData && shownFor !== filters) setShownFor(filters);
  const chosen = [filters.level, filters.topic, filters.series].filter(Boolean).length;

  return (
    // "data-wide" and "data-flush-top" give the page more room and no top padding (routes.tsx).
    // The measures the parts below share are set here.
    <section
      data-wide
      data-flush-top
      className="[--filters-w:15rem] [--margin-x:56px] [--pager-h:58px] [--row-h:92px] [--text-x:76px] max-md:[--margin-x:36px] max-md:[--text-x:50px]"
      ref={top}
    >
      {/* The desk colour reaches 24px past each side too, so the shadows of the sheet and the filter
          column, wider than the paper, do not peek out beside the bar while the list scrolls under it.
          On a phone only the bar stays on screen. */}
      <div
        className="sticky top-0 z-5 flex flex-col gap-4 bg-ground pt-8 shadow-[-24px_0_0_var(--ground),24px_0_0_var(--ground)] max-md:contents"
        ref={head}
      >
        <h1 className="m-0 text-xl font-extrabold text-blue-ink max-md:pt-5 max-md:pb-3">Lessons</h1>
        <LessonsBar
          text={search.text}
          onText={search.setText}
          filtersId={FILTERS_ID}
          filtersOpen={filtersOpen}
          onToggleFilters={() => setFiltersOpen((o) => !o)}
          chosen={chosen}
          canAddLessons={canAddLessons}
        />
        {/* The rounded top edge of the sheet, kept on screen while the list scrolls under the bar.
            Drawn over the real edge, so nothing changes before a scroll. */}
        <div
          className="pointer-events-none mt-1 grid grid-cols-[minmax(0,1fr)_var(--filters-w)] gap-(--gap) max-md:hidden"
          aria-hidden="true"
        >
          {/* Clipped to the side shadows, so none falls on the rows. */}
          <span
            className={`relative h-(--radius) rounded-t-(--radius) bg-paper shadow-paper [clip-path:inset(-30px_-30px_0_-30px)] ${MARGIN_LINE}`}
          />
        </div>
      </div>

      {/* Moved up under the edge above. */}
      <div className="-mt-(--radius) grid grid-cols-[minmax(0,1fr)_var(--filters-w)] items-stretch gap-(--gap) max-md:mt-0 max-md:flex max-md:flex-col">
        {/* First in the page order: on a phone the open filters come before the list. */}
        <LessonFilterColumn
          id={FILTERS_ID}
          filters={filters}
          onChange={setFilters}
          canClear={hasFilters(filters) || search.dirty}
          onClear={search.clear}
          open={filtersOpen}
        />
        {/* Ruled paper a full page tall even with fewer lessons, so it never jumps when a search or
            filter changes the number of rows; on a phone only as long as its rows. An old list kept on
            screen while the new one loads cannot be clicked: it may hold lessons the new search or
            filter leaves out. */}
        <div
          className={`relative col-start-1 row-start-1 flex min-h-[calc(8*var(--row-h)-1px+var(--pager-h))] flex-col overflow-clip rounded-(--radius) bg-paper shadow-paper aria-busy:pointer-events-none max-md:min-h-0 max-md:w-full ${MARGIN_LINE} before:pointer-events-none before:z-1`}
          aria-busy={lessons.isPlaceholderData}
        >
          {lessons.isPending && <Loading shape="rows" />}

          {lessons.isError && (
            <div role="alert" className={NOTE}>
              <p>Could not load lessons: {lessons.error.message}</p>
              <Button className="mt-3" onClick={() => lessons.refetch()}>
                Try again
              </Button>
            </div>
          )}

          {lessons.data?.length === 0 &&
            (noMatch ? (
              <NoMatch filters={shownFor} onClearSearch={search.clearSearch} />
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
                {/* the empty ruled lines of a page that is not full */}
                {Array.from({ length: PAGE_SIZE - shown.length }, (_, i) => (
                  <BlankRow key={`blank-${i}`} />
                ))}
              </ol>
              <Pager total={list.length} current={current} onPage={goToPage} />
            </>
          )}
        </div>
      </div>
    </section>
  );
}

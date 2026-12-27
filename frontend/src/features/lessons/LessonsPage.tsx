// S1 Lessons (screens.md, "S1 - Lessons"): a ruled sheet of lesson rows, 8 a page, always as tall
// as 8 rows, with the search and "Add lesson" on top and the filter column on the right.
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import type { LessonFilters } from "../../api/client";
import { lessonListQuery, useMe } from "../../api/queries";
import { filtersFromParams, filtersToParams, hasFilters, type FiltersChange } from "./filters";
import { LessonFilterColumn } from "./LessonFilters";
import { LessonRow } from "./LessonRow";
import { PAGE_SIZE, pageFromParams, pageOf } from "./pages";
import { Pager } from "./Pager";
import { useSearchText } from "./useSearchText";
import "./lessons.css";
import { Loading } from "../../components/Loading";

const FILTERS_ID = "lesson-filters";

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
    refetchInterval: (q) => (q.state.data?.some((l) => l.status === "GENERATING_QUIZ") ? 2000 : false),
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
    <section className="lessons" ref={top}>
      <div className="lessons__head" ref={head}>
        <h1>Lessons</h1>
        <div className="lessons__bar">
          <div className="lessons__search" role="search">
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input
              type="search"
              aria-label="Search"
              placeholder="Search by title"
              value={search.text}
              onChange={(e) => search.setText(e.target.value)}
            />
          </div>
          <button
            type="button"
            className="lessons__filters-button"
            aria-expanded={filtersOpen}
            aria-controls={FILTERS_ID}
            onClick={() => setFiltersOpen((o) => !o)}
          >
            Filters
            {chosen > 0 && (
              <span className="lessons__badge">
                {chosen}
                <span className="visually-hidden"> chosen</span>
              </span>
            )}
          </button>
          {canAddLessons && (
            <Link className="button lessons__add" to="/lessons/new">
              Add lesson
            </Link>
          )}
        </div>
        {/* The rounded top edge of the sheet, kept on screen while the list scrolls under the bar.
            Drawn over the real edge, so nothing changes before a scroll. */}
        <div className="lessons__caps" aria-hidden="true">
          <span className="lessons__cap" />
        </div>
      </div>

      <div className="lessons__layout">
        {/* First in the page order: on a phone the open filters come before the list. */}
        <LessonFilterColumn
          id={FILTERS_ID}
          filters={filters}
          onChange={setFilters}
          canClear={hasFilters(filters) || search.dirty}
          onClear={search.clear}
          open={filtersOpen}
        />
        <div className="lessons__sheet" aria-busy={lessons.isPlaceholderData}>
          {lessons.isPending && <Loading shape="rows" />}

          {lessons.isError && (
            <div role="alert" className="lessons__note">
              <p>Could not load lessons: {lessons.error.message}</p>
              <button type="button" className="button" onClick={() => lessons.refetch()}>
                Try again
              </button>
            </div>
          )}

          {lessons.data?.length === 0 &&
            (noMatch ? (
              <NoMatch filters={shownFor} onClearSearch={search.clearSearch} />
            ) : (
              <p className="lessons__note">
                No lessons yet.
                {canAddLessons && (
                  <>
                    {" "}
                    <Link to="/lessons/new">Add lesson</Link>
                  </>
                )}
              </p>
            ))}

          {list.length > 0 && (
            <>
              <ol className="lessons__list" aria-label="Lesson list">
                {shown.map((l, i) => (
                  <LessonRow key={l.id} lesson={l} number={current.start + i + 1} />
                ))}
                {/* the empty ruled lines of a page that is not full */}
                {Array.from({ length: PAGE_SIZE - shown.length }, (_, i) => (
                  <li key={`blank-${i}`} className="lesson-row lesson-row--blank" aria-hidden="true" />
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

// S1-AC16: what was searched for, and a way out in the same line. With filters and no search,
// "Clear filters" above is the way out.
function NoMatch({ filters, onClearSearch }: { filters: LessonFilters; onClearSearch: () => void }) {
  if (!filters.q) return <p className="lessons__note">No lessons match these filters.</p>;
  const filtered = !!(filters.level || filters.topic || filters.series);
  return (
    <p className="lessons__note">
      No lessons match <strong className="lessons__searched">"{filters.q}"</strong>
      {filtered ? " with these filters." : "."}{" "}
      <button type="button" className="link-button" onClick={onClearSearch}>
        Clear search
      </button>
    </p>
  );
}

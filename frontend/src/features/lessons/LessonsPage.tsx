import { useCallback, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { useMe } from "../../api/queries";
import { countChosen, filtersFromParams, filtersToParams, hasFilters, type FiltersChange } from "./filters";
import { LessonFilterColumn } from "./LessonFilterColumn";
import { LessonsBar } from "./LessonsBar";
import { LessonSheet } from "./LessonSheet";
import { pageFromParams } from "./pages";
import { MARGIN_LINE } from "./sheet";
import { useHeadHeight } from "./useHeadHeight";
import { useLessonList } from "./useLessonList";
import { useSearchText } from "./useSearchText";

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

  useHeadHeight(head, top);
  const { lessons, error, isOldList, retry, shownFor, noMatch } = useLessonList(filters);
  const goToPage = (page: number) => {
    const next = filtersToParams(filters);
    if (page > 1) next.set("page", String(page));
    setParams(next);
    top.current?.scrollIntoView?.({ block: "start" });
  };
  const chosen = countChosen(filters);

  return (
    // "data-wide" and "data-flush-top" give the page more room and no top padding (Layout.tsx).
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
        <LessonSheet
          lessons={lessons}
          error={error}
          isOldList={isOldList}
          onRetry={retry}
          noMatch={noMatch}
          shownFor={shownFor}
          page={pageFromParams(params)}
          onPage={goToPage}
          onClearSearch={search.clearSearch}
          canAddLessons={canAddLessons}
        />
      </div>
    </section>
  );
}

import { useCallback, useMemo, useRef, useState } from "react";
import { Navigate, useSearchParams } from "react-router";
import { ButtonLink } from "../../components/Button";
import { Icon } from "../../components/Icon";
import { PAGE_PATHS } from "../../constants/pagePaths";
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
  const filters = useMemo(() => filtersFromParams(params), [params]);
  // A new search or filter starts again on page 1: filtersToParams leaves the page out.
  const setFilters = useCallback<FiltersChange>((next, opts) => setParams(filtersToParams(next), opts), [setParams]);
  const search = useSearchText(filters, setFilters);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const top = useRef<HTMLElement>(null);
  const head = useRef<HTMLDivElement>(null);

  useHeadHeight(head, top);
  const { shown, error, isOldList, lastPage, retry } = useLessonList(filters, pageFromParams(params));
  const pageParams = (page: number) => {
    const next = filtersToParams(filters);
    if (page > 1) next.set("page", String(page));
    return next;
  };
  const goToPage = (page: number) => {
    setParams(pageParams(page));
    top.current?.scrollIntoView?.({ block: "start" });
  };
  const chosen = countChosen(filters);

  return (
    <section
      data-wide
      data-flush-top
      className="[--filters-w:15rem] [--margin-x:56px] [--pager-h:58px] [--row-h:92px] [--text-x:76px] max-md:[--margin-x:36px] max-md:[--text-x:50px]"
      ref={top}
    >
      {lastPage && <Navigate to={{ search: pageParams(lastPage).toString() }} replace />}
      {/* The desk colour reaches 24px past each side, or the shadows of the rows show beside the bar
          while they scroll under it. */}
      <div
        className="sticky top-0 z-5 flex flex-col gap-4 bg-ground pt-8 shadow-[-24px_0_0_var(--ground),24px_0_0_var(--ground)] max-md:contents"
        ref={head}
      >
        <div className="flex items-center justify-between gap-3 max-md:pt-5 max-md:pb-3">
          <h1 className="text-xl font-extrabold text-blue-ink">Lessons</h1>
          {/* -my-1.5: the button is taller than the heading's line and must not move what is around it. */}
          <ButtonLink size="small" className="-my-1.5 md:hidden pointer-coarse:min-h-11" to={PAGE_PATHS.addLesson}>
            <Icon name="add" />
            Add lesson
          </ButtonLink>
        </div>
        <LessonsBar
          text={search.text}
          onText={search.setText}
          filtersId={FILTERS_ID}
          filtersOpen={filtersOpen}
          onToggleFilters={() => setFiltersOpen((o) => !o)}
          chosen={chosen}
        />
        {/* The sheet's rounded top edge, drawn over the real one so it stays while the list scrolls. */}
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

      <div className="-mt-(--radius) grid grid-cols-[minmax(0,1fr)_var(--filters-w)] items-stretch gap-(--gap) max-md:mt-0 max-md:flex max-md:flex-col">
        {/* First in the page: on a phone the open filters come before the list. */}
        <LessonFilterColumn
          id={FILTERS_ID}
          filters={filters}
          onChange={setFilters}
          canClear={hasFilters(filters) || search.dirty}
          onClear={search.clear}
          open={filtersOpen}
        />
        <LessonSheet
          shown={shown}
          error={error}
          isOldList={isOldList}
          onRetry={retry}
          onPage={goToPage}
          onClearSearch={search.clearSearch}
        />
      </div>
    </section>
  );
}

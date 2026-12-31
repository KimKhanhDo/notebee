import { useRef } from "react";
import type { LessonFilters } from "../../api/client";
import { useSeries, useTopics } from "../../api/queries";
import { LEVELS } from "../../lib/levels";
import { countChosen, optionsFor, WHOSE_OPTIONS, type FiltersChange } from "./filters";
import { TextButton } from "../../components/Button";
import { FilterDropdown } from "./FilterDropdown";
import { FilterGroup } from "./FilterGroup";
import { FilterOptions } from "./FilterOptions";

interface Props {
  id: string;
  filters: LessonFilters; // normalised
  onChange: FiltersChange;
  canClear: boolean;
  onClear: () => void;
  open: boolean; // matters on a phone only
}

export function LessonFilterColumn({ id, filters, onChange: change, canClear, onClear, open }: Props) {
  // Only the first filter adds a history entry, so one Back returns to the full list.
  const onChange = (next: LessonFilters) => change(next, { replace: countChosen(filters) > 0 });
  const topics = useTopics(filters.whose);
  const series = useSeries(filters.whose);
  const column = useRef<HTMLElement>(null);

  const topic = optionsFor(topics.data ?? [], filters.topic);
  const ser = optionsFor(series.data ?? [], filters.series);

  return (
    // "z-6" puts the column's rounded top over the bottom of the head.
    <aside
      ref={column}
      id={id}
      className="sticky top-[calc(var(--head-h,0px)-var(--radius))] z-6 col-start-2 row-start-1 flex h-[min(calc(8*var(--row-h)-1px+var(--pager-h)),calc(100dvh-var(--head-h,0px)+var(--radius)-48px))] min-h-fit faint-scrollbar flex-col self-start rounded-(--radius) bg-paper px-3 pt-5 pb-4 shadow-paper max-md:static max-md:hidden max-md:h-auto max-md:w-full max-md:data-open:block too-low-window:min-h-0 too-low-window:overflow-y-auto"
      data-open={open || undefined}
      aria-label="Filters"
    >
      <FilterGroup label="Lessons">
        <FilterOptions
          name="whose"
          allLabel="All"
          options={WHOSE_OPTIONS}
          value={filters.whose ?? ""}
          onChange={(v) => onChange({ ...filters, whose: WHOSE_OPTIONS.find((o) => o.value === v)?.value })}
        />
      </FilterGroup>
      <FilterGroup label="Level">
        <FilterOptions
          name="level"
          allLabel="All levels"
          options={LEVELS}
          value={filters.level ?? ""}
          onChange={(v) => onChange({ ...filters, level: LEVELS.find((l) => l.value === v)?.value })}
        />
      </FilterGroup>
      <FilterDropdown
        name="topic"
        label="Topic"
        allLabel="All topics"
        {...topic}
        onChange={(v) => onChange({ ...filters, topic: v || undefined })}
      />
      <FilterDropdown
        name="series"
        label="Series"
        allLabel="All series"
        {...ser}
        onChange={(v) => onChange({ ...filters, series: v || undefined })}
      />
      {/* Invisible, not removed, so the column does not move when it appears. */}
      <button
        type="button"
        className="mt-[18px] ml-3 inline-flex flex-none cursor-pointer items-center gap-[7px] self-start rounded-pill bg-blue py-2 pr-4 pl-[13px] text-sm leading-[1.2] font-bold text-on-blue transition-[background-color] hover:bg-blue-hover disabled:invisible low-window:mt-2.5"
        onClick={() => {
          onClear();
          // The button hides once pressed: keep a keyboard user in the filters.
          column.current?.querySelector<HTMLInputElement>("input")?.focus();
        }}
        disabled={!canClear}
        aria-hidden={!canClear || undefined}
      >
        <svg
          className="size-3 fill-none stroke-current stroke-[2.6] [stroke-linecap:round]"
          viewBox="0 0 24 24"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
        Clear filters
      </button>
      {(topics.isError || series.isError) && (
        <p role="alert" className="mx-3 mt-3 text-sm text-red-pen">
          Could not load the topic or series list.{" "}
          <TextButton
            onClick={() => {
              if (topics.isError) void topics.refetch();
              if (series.isError) void series.refetch();
            }}
          >
            Try again
          </TextButton>
        </p>
      )}
    </aside>
  );
}

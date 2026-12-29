// S1 filter column: level as a radio group, topic and series as drop-down lists of radios, and
// "Clear filters". The column is as tall as the sheet (S1-AC14).
import { useRef } from "react";
import type { LessonFilters } from "../../api/client";
import { useSeries, useTopics } from "../../api/queries";
import { LEVELS } from "../../lib/lesson";
import type { FiltersChange } from "./filters";
import { TextButton } from "../../components/Button";
import { FilterGroup } from "./FilterGroup";

interface Props {
  id: string;
  filters: LessonFilters; // normalised (see filters.ts)
  onChange: FiltersChange;
  canClear: boolean;
  onClear: () => void;
  open: boolean; // on a phone the column shows only when "Filters" is pressed
}

export function LessonFilterColumn({ id, filters, onChange: change, canClear, onClear, open }: Props) {
  // The first filter adds a history entry, so Back returns to the full list; later changes
  // (each arrow-key step in a group, for one) replace it instead of adding one per step.
  const onChange = (next: LessonFilters) =>
    change(next, { replace: Boolean(filters.level || filters.topic || filters.series) });
  const topics = useTopics();
  const series = useSeries();
  const column = useRef<HTMLElement>(null);

  const topic = pick(topics.data?.map((t) => t.name) ?? [], filters.topic);
  const ser = pick(series.data ?? [], filters.series);

  return (
    // A paper column that does not scroll: it stays right under the head, as tall as the sheet, or as
    // the window leaves room for, whichever is less. "z-6", over the head's bottom, shows its own
    // rounded top. On a phone it is part of the page, above the list.
    <aside
      ref={column}
      id={id}
      className="sticky top-[calc(var(--head-h,0px)-var(--radius))] z-6 col-start-2 row-start-1 flex h-[min(calc(8*var(--row-h)-1px+var(--pager-h)),calc(100dvh-var(--head-h,0px)+var(--radius)-48px))] min-h-0 flex-col self-start rounded-(--radius) bg-paper px-3 pt-5 pb-4 shadow-paper max-md:static max-md:hidden max-md:h-auto max-md:w-full max-md:data-open:block"
      data-open={open || undefined}
      aria-label="Filters"
    >
      <FilterGroup
        name="level"
        label="Level"
        allLabel="All levels"
        options={LEVELS}
        value={filters.level ?? ""}
        onChange={(v) => onChange({ ...filters, level: LEVELS.find((l) => l.value === v)?.value })}
      />
      <FilterGroup
        name="topic"
        label="Topic"
        allLabel="All topics"
        {...topic}
        dropdown
        onChange={(v) => onChange({ ...filters, topic: v || undefined })}
      />
      <FilterGroup
        name="series"
        label="Series"
        allLabel="All series"
        {...ser}
        dropdown
        onChange={(v) => onChange({ ...filters, series: v || undefined })}
      />
      {/* Kept in place while hidden, so the column does not move when it appears. */}
      <button
        type="button"
        // A solid blue pill. Hidden, not removed, while there is nothing to clear.
        className="mt-[18px] mr-0 mb-0 ml-3 inline-flex flex-none cursor-pointer items-center gap-[7px] self-start rounded-pill border-0 bg-blue py-2 pr-4 pl-[13px] [font-family:inherit] text-sm leading-[1.2] font-bold text-on-blue transition-[background-color] hover:bg-blue-hover disabled:invisible"
        onClick={() => {
          onClear();
          // The button hides once pressed: keep a keyboard user in the filters, on "All levels".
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
        <p role="alert" className="mx-3 mt-3 mb-0 text-sm text-red-pen">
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

// Sorted options plus the selected value. The API matches names case-insensitively,
// so "family" in the URL selects "Family"; an unknown value stays selectable.
function pick(
  names: string[],
  current: string | undefined,
): { options: { value: string; label: string }[]; value: string } {
  const sorted = [...names].sort((a, b) => a.localeCompare(b));
  const options = (list: string[]) => list.map((n) => ({ value: n, label: n }));
  if (!current) return { options: options(sorted), value: "" };
  const match = sorted.find((n) => n.toLowerCase() === current.toLowerCase());
  return match
    ? { options: options(sorted), value: match }
    : { options: options([current, ...sorted]), value: current };
}

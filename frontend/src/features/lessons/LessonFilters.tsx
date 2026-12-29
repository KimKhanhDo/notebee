// S1 filter column: level as a radio group, topic and series as drop-down lists of radios, and
// "Clear filters". The column is as tall as the sheet (S1-AC14).
import { useEffect, useId, useRef, useState } from "react";
import type { LessonFilters } from "../../api/client";
import { useSeries, useTopics } from "../../api/queries";
import { LEVELS } from "../../lib/lesson";
import type { FiltersChange } from "./filters";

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
    <aside ref={column} id={id} className="lesson-filters" data-open={open || undefined} aria-label="Filters">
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
        className="lesson-filters__clear"
        onClick={() => {
          onClear();
          // The button hides once pressed: keep a keyboard user in the filters, on "All levels".
          column.current?.querySelector<HTMLInputElement>("input")?.focus();
        }}
        disabled={!canClear}
        aria-hidden={!canClear || undefined}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
        Clear filters
      </button>
      {(topics.isError || series.isError) && (
        <p role="alert" className="lesson-filters__error">
          Could not load the topic or series list.{" "}
          <button
            type="button"
            className="link-button"
            onClick={() => {
              if (topics.isError) void topics.refetch();
              if (series.isError) void series.refetch();
            }}
          >
            Try again
          </button>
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

interface FilterGroupProps {
  name: string;
  label: string;
  allLabel: string; // the "no filter" option
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
  dropdown?: boolean; // one line with the chosen option, opening the list under it
}

function FilterGroup({ name, label, allLabel, options, value, onChange, dropdown = false }: FilterGroupProps) {
  const rows = [{ value: "", label: allLabel }, ...options];
  const chosen = rows.find((o) => o.value === value) ?? rows[0];
  const listId = useId();
  const group = useRef<HTMLFieldSetElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  const close = (refocus: boolean) => {
    setOpen(false);
    if (refocus) toggle.current?.focus();
  };

  // Open: the chosen option is scrolled into the list's view and takes the focus.
  useEffect(() => {
    const el = list.current;
    if (!open || !el) return;
    const input = el.querySelector<HTMLInputElement>("input:checked") ?? el.querySelector("input");
    const option = input?.closest("label");
    if (option) el.scrollTop = option.offsetTop - (el.clientHeight - option.offsetHeight) / 2; // the list is its offset parent
    input?.focus();
  }, [open]);

  // While open: a press or the focus outside the group closes the list; Escape or Enter closes
  // it and returns to the toggle.
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => {
      if (!(e.target instanceof Node && group.current?.contains(e.target))) setOpen(false);
    };
    const key = (e: KeyboardEvent) => {
      if ((e.key === "Escape" || e.key === "Enter") && e.target instanceof Node && group.current?.contains(e.target)) {
        e.preventDefault();
        setOpen(false);
        toggle.current?.focus();
      }
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("focusin", away);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("focusin", away);
      document.removeEventListener("keydown", key);
    };
  }, [open]);

  const radios = rows.map((o) => (
    <label key={o.value} className="lesson-filters__option">
      <input
        type="radio"
        name={name}
        value={o.value}
        checked={o.value === value}
        onChange={() => onChange(o.value)}
        // A press chooses and closes; the arrow keys (detail 0) move the choice and keep it open.
        onClick={dropdown ? (e) => e.detail > 0 && close(true) : undefined}
      />
      {o.label}
    </label>
  ));

  if (!dropdown) {
    return (
      <fieldset className="lesson-filters__group">
        <legend>{label}</legend>
        {radios}
      </fieldset>
    );
  }

  return (
    <fieldset ref={group} className="lesson-filters__group">
      <legend>{label}</legend>
      <button
        ref={toggle}
        type="button"
        className="lesson-filters__pick"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen(!open)}
      >
        <span className={value ? "lesson-filters__chosen" : undefined}>{chosen.label}</span>
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      <div ref={list} id={listId} className="lesson-filters__list" hidden={!open}>
        {radios}
      </div>
    </fieldset>
  );
}

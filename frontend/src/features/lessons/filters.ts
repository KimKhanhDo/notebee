import type { LessonFilters } from "../../api/client";
import { LEVELS } from "../../lib/levels";
import { sameName } from "../../lib/lessonInfo";
import { toSearchParams } from "../../lib/searchParams";
import type { Level } from "../../types";

const isLevel = (s: string | undefined): s is Level => LEVELS.some((l) => l.value === s);
// Values are trimmed here, once, so every other place sees the same "set or not".
const clean = (s: string | null | undefined) => s?.trim() || undefined;

// Filters as the address or the UI gives them: the level is not checked yet.
type RawFilters = Omit<LessonFilters, "level"> & { level?: string };

export function normaliseFilters(f: RawFilters): LessonFilters {
  const out: LessonFilters = {};
  const q = clean(f.q);
  if (q) out.q = q;
  const level = clean(f.level)?.toUpperCase(); // ?level=easy works, like topic and series
  if (isLevel(level)) out.level = level;
  const topic = clean(f.topic);
  if (topic) out.topic = topic;
  const series = clean(f.series);
  if (series) out.series = series;
  return out;
}

export function filtersFromParams(p: URLSearchParams): LessonFilters {
  return normaliseFilters({
    q: p.get("q") ?? undefined,
    level: p.get("level") ?? undefined,
    topic: p.get("topic") ?? undefined,
    series: p.get("series") ?? undefined,
  });
}

// Normalised again because UI input is raw; also fixes the param order (q, level, topic, series).
export const filtersToParams = (f: LessonFilters) => toSearchParams({ ...normaliseFilters(f) });

// Expects normalised filters, as filtersFromParams returns.
export const hasFilters = (f: LessonFilters) => Object.values(f).some(Boolean);

// How many of level, topic and series are set; the search is not counted.
export const countChosen = (f: LessonFilters) => [f.level, f.topic, f.series].filter(Boolean).length;

export type FiltersChange = (next: LessonFilters, opts?: { replace?: boolean }) => void;

// Sorted options plus the selected value. The API matches names case-insensitively,
// so "family" in the URL selects "Family"; an unknown value stays selectable.
export function optionsFor(
  names: string[],
  current: string | undefined,
): { options: { value: string; label: string }[]; value: string } {
  const sorted = [...names].sort((a, b) => a.localeCompare(b));
  const options = (list: string[]) => list.map((n) => ({ value: n, label: n }));
  if (!current) return { options: options(sorted), value: "" };
  const match = sorted.find((n) => sameName(n, current));
  return match
    ? { options: options(sorted), value: match }
    : { options: options([current, ...sorted]), value: current };
}

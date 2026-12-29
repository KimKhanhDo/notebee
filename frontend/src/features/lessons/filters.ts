// S1 filters live in the URL (?q=&level=&topic=&series=) so reload and Back keep them.
// Values are trimmed here, once, so every other place sees the same "set or not".
import { toSearchParams, type LessonFilters } from "../../api/client";
import { LEVELS } from "../../lib/lesson";
import type { Level } from "../../types";

const isLevel = (s: string | undefined): s is Level => LEVELS.some((l) => l.value === s);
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

export type FiltersChange = (next: LessonFilters, opts?: { replace?: boolean }) => void;

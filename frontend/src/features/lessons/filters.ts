import type { LessonFilters } from "../../api/client";
import { LEVELS } from "../../lib/levels";
import { sameName } from "../../lib/lessonInfo";
import { toSearchParams } from "../../lib/searchParams";
import type { Level, Whose } from "../../types";

export const WHOSE_OPTIONS: { value: Whose; label: string }[] = [
  { value: "MINE", label: "Mine" },
  { value: "SHARED_WITH_ME", label: "Shared with me" },
];

const isLevel = (s: string | undefined): s is Level => LEVELS.some((l) => l.value === s);
const isWhose = (s: string | undefined): s is Whose => WHOSE_OPTIONS.some((o) => o.value === s);
const clean = (s: string | null | undefined) => s?.trim() || undefined;

type RawFilters = Omit<LessonFilters, "whose" | "level"> & { whose?: string; level?: string };

export function normaliseFilters(f: RawFilters): LessonFilters {
  const out: LessonFilters = {};
  const q = clean(f.q);
  if (q) out.q = q;
  const whose = clean(f.whose)?.toUpperCase();
  if (isWhose(whose)) out.whose = whose;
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
    whose: p.get("whose") ?? undefined,
    level: p.get("level") ?? undefined,
    topic: p.get("topic") ?? undefined,
    series: p.get("series") ?? undefined,
  });
}

// Normalised again, as UI input is raw; this also fixes the order of the params.
export const filtersToParams = (f: LessonFilters) => toSearchParams({ ...normaliseFilters(f) });

// Expects normalised filters, as filtersFromParams returns.
export const hasFilters = (f: LessonFilters) => Object.values(f).some(Boolean);

export const countChosen = (f: LessonFilters) => [f.whose, f.level, f.topic, f.series].filter(Boolean).length;

export type FiltersChange = (next: LessonFilters, opts?: { replace?: boolean }) => void;

// The API matches names ignoring capitals, so "family" in the URL selects "Family". An unknown
// value stays selectable.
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

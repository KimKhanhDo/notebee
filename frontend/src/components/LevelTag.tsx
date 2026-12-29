// The level as a tag with three small bars: one filled for Easy, two for Medium, three for Hard.
// Used on S3 (lesson info) and S6 (the "Pick lessons" rows).
import { LEVELS } from "../lib/lesson";
import type { Level } from "../types";

const BAR_HEIGHTS = ["h-[5px]", "h-[8.5px]", "h-3"];

export function LevelTag({ level, className = "" }: { level: Level; className?: string }) {
  const i = LEVELS.findIndex((l) => l.value === level);
  return (
    // "level-tag" has no rules of its own: S6 sizes the tag through it.
    <span
      className={`level-tag inline-flex items-center gap-[7px] rounded-pill bg-paper py-[3px] pr-3 pl-2.5 font-bold text-blue-ink shadow-[inset_0_0_0_1.5px_var(--blue-light)] ${className}`}
    >
      <span className="inline-flex h-3 items-end gap-0.5" aria-hidden="true">
        {BAR_HEIGHTS.map((height, bar) => (
          <i key={height} className={`w-[3px] rounded-[2px] ${height} ${bar <= i ? "bg-blue" : "bg-blue-light"}`} />
        ))}
      </span>
      {LEVELS[i]?.label ?? level}
    </span>
  );
}

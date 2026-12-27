// The level as a tag with three small bars: one filled for Easy, two for Medium, three for Hard.
// Used on S3 (lesson info) and S6 (the "Pick lessons" rows).
import { LEVELS } from "../lib/lesson";
import type { Level } from "../types";
import "./level-tag.css";

export function LevelTag({ level }: { level: Level }) {
  const i = LEVELS.findIndex((l) => l.value === level);
  return (
    <span className="level-tag" data-level={i + 1}>
      <span className="level-tag__bars" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      {LEVELS[i]?.label ?? level}
    </span>
  );
}

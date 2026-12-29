// Level as three choices side by side. Radios underneath: Tab reaches the group, the arrow keys choose.
import { useId } from "react";
import { FieldError } from "../../components/TextFields";
import { LEVELS } from "../../lib/lesson";
import { RequiredStar } from "./Field";
import type { LessonInfoDraft } from "./info";

interface Props {
  level: LessonInfoDraft["level"];
  onChange: (level: LessonInfoDraft["level"]) => void;
  error?: string;
}

export function LevelField({ level, onChange, error }: Props) {
  const name = useId();
  return (
    <fieldset className="m-0 border-0 p-0" aria-invalid={!!error || undefined}>
      <legend className="mb-1.5 p-0 text-[0.88rem] font-extrabold">
        Level
        <RequiredStar />
      </legend>
      <div
        className={`inline-flex gap-1 rounded-sm bg-blue-tint p-1 max-sm:flex ${error ? "shadow-[inset_0_0_0_2px_var(--red-pen)]" : ""}`}
      >
        {LEVELS.map((l) => (
          <label key={l.value} className="group relative max-sm:flex-1">
            <input
              className="peer absolute inset-0 m-0 cursor-pointer opacity-0"
              type="radio"
              name={name}
              value={l.value}
              checked={level === l.value}
              required
              onChange={() => onChange(l.value)}
            />
            <span className="block min-w-21 rounded-[9px] px-4.5 py-[7px] text-center text-[0.92rem] font-bold text-blue-ink transition-[background-color,box-shadow] group-hover:bg-[rgb(255_255_255/0.5)] peer-checked:bg-paper peer-checked:text-ink peer-checked:shadow-paper peer-focus-visible:[box-shadow:var(--focus)] max-sm:min-w-0">
              {l.label}
            </span>
          </label>
        ))}
      </div>
      {error && <FieldError>{error}</FieldError>}
    </fieldset>
  );
}

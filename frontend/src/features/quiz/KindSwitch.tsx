import { useId } from "react";
import type { QuizMode } from "../../types";
import { QUIZ_KINDS } from "./modes";

interface Props {
  kind: QuizMode;
  onChange: (kind: QuizMode) => void;
  disabled?: boolean;
  className?: string;
}

export function KindSwitch({ kind, onChange, disabled, className = "" }: Props) {
  const name = useId();
  return (
    <fieldset className={`m-0 min-w-0 border-none p-0 disabled:opacity-60 ${className}`} disabled={disabled}>
      <legend className="m-0 mb-1.5 p-0 text-[0.82rem] font-extrabold text-ink-soft">Kind of questions</legend>
      <div className="flex gap-1 rounded-sm bg-blue-tint p-1">
        {QUIZ_KINDS.map((k) => (
          <label key={k.value} className="group relative flex-1">
            <input
              className="peer absolute inset-0 m-0 cursor-pointer opacity-0"
              type="radio"
              name={name}
              value={k.value}
              checked={kind === k.value}
              onChange={() => onChange(k.value)}
            />
            <span className="block rounded-[9px] px-1 py-2 text-center text-[0.82rem] font-bold whitespace-nowrap text-blue-ink transition-[background-color,box-shadow] group-hover:bg-[color-mix(in_srgb,var(--paper)_50%,transparent)] peer-checked:bg-paper peer-checked:text-ink peer-checked:shadow-paper peer-focus-visible:shadow-(--focus)">
              {k.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

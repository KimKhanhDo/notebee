// "Kind of questions" as three choices side by side (Mixed, Multiple choice, Fill-in), as Level on
// S2 and S3. Radios underneath, so the arrow keys move between them. Used in the S4 and S6 panel,
// and on the S6 choices.
import { useId } from "react";
import type { QuizMode } from "../../types";
import { QUIZ_KINDS } from "./modes";
import "./quiz.css";

interface Props {
  kind: QuizMode;
  onChange: (kind: QuizMode) => void;
  disabled?: boolean;
}

export function KindSwitch({ kind, onChange, disabled }: Props) {
  const name = useId();
  return (
    <fieldset className="kind-switch" disabled={disabled}>
      <legend>Kind of questions</legend>
      <div className="kind-switch__options">
        {QUIZ_KINDS.map((k) => (
          <label key={k.value} className="kind-switch__option">
            <input
              type="radio"
              name={name}
              value={k.value}
              checked={kind === k.value}
              onChange={() => onChange(k.value)}
            />
            <span>{k.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

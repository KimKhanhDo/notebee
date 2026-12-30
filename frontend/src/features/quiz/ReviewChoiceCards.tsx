import { useId } from "react";
import type { LessonSummary, ReviewChoice, ReviewWordCounts } from "../../types";
import { CHOICES } from "./reviewOptions";
import { isAvailable } from "./reviewRules";

const LOOK = {
  off: "cursor-default opacity-50 shadow-paper",
  open: "cursor-pointer shadow-paper",
  chosen: "-translate-y-0.75 cursor-pointer shadow-lift",
};

interface Props {
  choice: ReviewChoice;
  counts: ReviewWordCounts;
  lessons: LessonSummary[];
  onPick: (choice: ReviewChoice) => void;
}

export function ReviewChoiceCards({ choice, counts, lessons, onPick }: Props) {
  const idBase = useId();

  return (
    <fieldset className="m-0 min-w-0 border-none p-0">
      <legend className="m-0 mb-2.5 p-0 text-[0.9rem] font-extrabold text-ink-soft">What to review</legend>
      <div className="grid grid-cols-2 gap-4 max-sm:grid-cols-1 max-sm:gap-2.5">
        {CHOICES.map((c) => {
          const off = !isAvailable(c.value, counts, lessons);
          const checked = choice === c.value;
          // A faded card is never shown as chosen, even when S6 falls back to it.
          const state = off ? "off" : checked ? "chosen" : "open";
          return (
            <label
              key={c.value}
              className={`group relative flex min-h-30 items-center gap-4.5 rounded-(--radius) bg-paper p-(--pad) transition-[box-shadow,translate] duration-250 has-focus-visible:shadow-[var(--focus),var(--lift)] max-sm:min-h-0 max-sm:gap-3.5 ${LOOK[state]}`}
            >
              {/* Covers the card, so that a tap anywhere picks it. */}
              <input
                className="absolute inset-0 m-0 cursor-pointer opacity-0 disabled:cursor-default"
                type="radio"
                name="choice"
                value={c.value}
                checked={checked}
                disabled={off}
                onChange={() => onPick(c.value)}
                aria-labelledby={`${idBase}-${c.value}`}
                aria-describedby={`${idBase}-${c.value}-text`}
              />
              <img
                className={`size-17 flex-none transition-[rotate] duration-300 max-sm:size-11.5 ${off ? "" : "group-hover:-rotate-6"}`}
                src={c.picture}
                alt=""
                width="68"
                height="68"
              />
              <span className="grid min-w-0 gap-0.75">
                <span className="text-[1.1rem] font-extrabold max-sm:text-base" id={`${idBase}-${c.value}`}>
                  {c.label}
                </span>
                <span
                  className="text-[0.9rem] font-semibold text-ink-soft max-sm:text-[0.84rem]"
                  id={`${idBase}-${c.value}-text`}
                >
                  {c.text}
                </span>
              </span>
              <span
                className={`ml-auto size-6 flex-none rounded-[50%] transition-[box-shadow] duration-250 ${state === "chosen" ? "shadow-[inset_0_0_0_7px_var(--blue)]" : "shadow-[inset_0_0_0_2px_var(--rule)]"}`}
                aria-hidden="true"
              />
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

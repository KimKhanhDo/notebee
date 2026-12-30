import { useId } from "react";
import { Icon } from "../../components/Icon";
import { LevelTag } from "../../components/LevelTag";
import type { LessonSummary } from "../../types";

interface Props {
  lessons: LessonSummary[];
  tickedIds: string[];
  onToggle: (id: string) => void;
}

export function ReviewLessonPicker({ lessons, tickedIds, onToggle }: Props) {
  const idBase = useId();

  return (
    <fieldset className="relative m-0 min-w-0 rounded-(--radius) border-none bg-paper p-(--pad) shadow-paper">
      <legend className="float-left m-0 mb-1.5 p-0 text-base font-extrabold text-ink">
        Tick the lessons to review
      </legend>
      <p
        className="absolute top-4.5 right-5.5 m-0 text-[0.85rem] font-bold text-ink-soft max-sm:top-3 max-sm:right-3.5"
        aria-live="polite"
      >
        {tickedIds.length ? `${tickedIds.length} ticked` : "None ticked"}
      </p>
      <ul className="clear-both m-0 max-h-72 [scrollbar-width:thin] [scrollbar-color:var(--blue-light)_transparent] list-none overflow-auto p-0 max-sm:max-h-none">
        {lessons.map((l) => (
          <li key={l.id} className="py-1.25 not-first:[border-top:1px_solid_var(--rule-soft)]">
            <label className="group relative flex min-h-15 cursor-pointer items-center gap-3.5 rounded-[14px] px-3.5 py-2.5 transition-[background-color] duration-200 hover:bg-blue-tint">
              <input
                className="peer absolute inset-0 m-0 cursor-pointer opacity-0"
                type="checkbox"
                checked={tickedIds.includes(l.id)}
                onChange={() => onToggle(l.id)}
                aria-labelledby={`${idBase}-${l.id}`}
              />
              {/* A rounded square, unlike the round rings of the cards: several can be ticked. */}
              <span
                className="grid size-6 flex-none place-items-center rounded-[7px] bg-paper text-[#fff] shadow-[inset_0_0_0_2px_var(--blue-light)] transition-[background-color,box-shadow] duration-200 group-hover:shadow-[inset_0_0_0_2px_var(--blue)] peer-checked:bg-blue peer-checked:[box-shadow:none] peer-focus-visible:shadow-(--focus) [&_svg]:size-3.5 [&_svg]:stroke-3 [&_svg]:opacity-0 peer-checked:[&_svg]:opacity-100"
                aria-hidden="true"
              >
                <Icon name="check" />
              </span>
              <span className="grid min-w-0 flex-1">
                <span className="font-extrabold text-blue-ink" id={`${idBase}-${l.id}`}>
                  {l.title}
                </span>
                {l.series && <span className="text-[0.82rem] font-semibold text-ink-soft">{l.series}</span>}
              </span>
              <LevelTag level={l.level} className="min-w-22 flex-none justify-center text-[0.75rem]" />
            </label>
          </li>
        ))}
      </ul>
    </fieldset>
  );
}

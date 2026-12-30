import { Cross, Tick } from "./marks";
import type { AnswerState } from "./run";

const LOOK = {
  open: "bg-field font-semibold text-ink shadow-[inset_0_0_0_1px_var(--rule)] hover:not-disabled:bg-[color-mix(in_srgb,var(--blue-tint)_45%,var(--field))] hover:not-disabled:shadow-[inset_0_0_0_1px_var(--blue-light)]",
  right: "bg-green-tint font-bold text-green-tick shadow-[inset_0_0_0_1px_var(--green-tick)]",
  wrong: "bg-red-tint font-semibold text-red-pen shadow-[inset_0_0_0_1px_var(--red-pen)]",
  other: "bg-field font-semibold text-ink opacity-60 shadow-[inset_0_0_0_1px_var(--rule)]",
};

interface Props {
  label: string;
  options: string[];
  rightAnswer: string;
  answer: AnswerState | undefined;
  lang: string | undefined;
  readOnly: boolean | undefined;
  onAnswer: (option: string) => void;
}

export function Options({ label, options, rightAnswer, answer, lang, readOnly, onAnswer }: Props) {
  const long = options.some((o) => o.length > 28); // characters: about a whole sentence
  const size = readOnly ? "min-h-9.5 py-1.5 text-[0.92rem]" : "min-h-10.5 py-2 text-[0.98rem] max-[60rem]:min-h-11";

  return (
    <div
      className={`grid grid-cols-[1fr] gap-2.5 ${long ? "" : "min-[36rem]:grid-cols-[1fr_1fr]"}`}
      role="group"
      aria-label={label}
    >
      {options.map((o) => {
        const right = !!answer && o === rightAnswer;
        const wrong = !!answer && !right && o === answer.userAnswer;
        const state = !answer ? "open" : right ? "right" : wrong ? "wrong" : "other";
        return (
          <button
            key={o}
            type="button"
            lang={lang}
            className={`flex cursor-pointer items-center gap-2.5 rounded-sm border-none px-3.5 text-left [font-family:inherit] leading-[inherit] transition-[background-color,box-shadow] duration-200 disabled:cursor-default ${size} ${LOOK[state]}`}
            disabled={!!answer}
            aria-pressed={answer?.userAnswer === o}
            onClick={() => onAnswer(o)}
          >
            <span className={wrong ? "line-through decoration-[1.5px]" : undefined}>{o}</span>
            {right && <Tick />}
            {wrong && <Cross />}
          </button>
        );
      })}
    </div>
  );
}

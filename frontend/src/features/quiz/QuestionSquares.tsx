import type { Question } from "../../types";
import type { Answers } from "./run";

const LOOK = {
  open: "bg-field text-ink-soft shadow-[inset_0_0_0_1.5px_var(--rule)] hover:shadow-[inset_0_0_0_1px_var(--blue)]",
  next: "bg-blue-tint text-blue-ink",
  right: "bg-green-tint text-green-tick",
  wrong: "bg-red-tint text-red-pen",
};

interface Props {
  questions: Question[];
  answers: Answers;
  nextOpen: Question | undefined; // the question to answer next
  onSquare: (question: Question) => void;
}

export function QuestionSquares({ questions, answers, nextOpen, onSquare }: Props) {
  return (
    // The padding, taken off the margins again, keeps the sideways scroll from cutting off the focus ring.
    <ol
      className="m-0 mt-4 mb-4.5 grid list-none grid-cols-[repeat(7,1fr)] gap-1.25 p-0 max-[60rem]:-mx-1 max-[60rem]:mt-2 max-[60rem]:mb-2.5 max-[60rem]:flex max-[60rem]:scroll-px-1 max-[60rem]:[scrollbar-width:none] max-[60rem]:gap-1.5 max-[60rem]:overflow-x-auto max-[60rem]:p-1"
      aria-label="Questions"
    >
      {questions.map((q, i) => {
        const a = answers[q.id];
        const state = a ? (a.correct ? "right" : "wrong") : q === nextOpen ? "next" : "open";
        const said = a ? (a.correct ? ", right" : ", wrong") : "";
        return (
          <li key={q.id} className="max-[60rem]:flex-[0_0_40px]">
            <button
              type="button"
              className={`grid h-8 w-full cursor-pointer place-items-center rounded-[8px] border-none p-0 [font-family:inherit] text-[0.78rem] leading-[inherit] font-extrabold tabular-nums transition-[background-color,box-shadow] duration-200 max-[60rem]:h-10 max-[60rem]:text-[0.85rem] ${LOOK[state]}`}
              aria-label={`Question ${i + 1}${said}`}
              onClick={() => onSquare(q)}
            >
              {i + 1}
            </button>
          </li>
        );
      })}
    </ol>
  );
}

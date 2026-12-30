import { useRef, type ReactNode } from "react";
import type { Question, QuizMode } from "../../types";
import { KindSwitch } from "./KindSwitch";
import { QuestionSquares } from "./QuestionSquares";
import type { Answers } from "./run";
import { SlimBar } from "./SlimBar";

const KEY =
  "before:mr-1.25 before:inline-block before:size-2.75 before:rounded-[4px] before:align-[-1px] before:content-['']";

interface Props {
  questions: Question[];
  answers: Answers;
  nextOpen: Question | undefined;
  ended: boolean;
  onSquare: (question: Question) => void;
  kind: QuizMode;
  onKindChange: (kind: QuizMode) => void;
  restarting: boolean;
  children: ReactNode;
}

export function QuizPanel(props: Props) {
  const { questions, answers, nextOpen, ended, onSquare, kind, onKindChange, restarting, children } = props;
  const panel = useRef<HTMLElement>(null);
  const total = questions.length;
  const answered = Object.keys(answers).length;

  return (
    <>
      <SlimBar panel={panel} answered={answered} total={total} />
      <aside
        className="rounded-(--radius) bg-paper p-5.5 shadow-paper [grid-area:panel] max-[60rem]:p-4 min-[60rem]:sticky min-[60rem]:top-6"
        ref={panel}
        aria-label="Quiz progress"
      >
        <p className="m-0 mb-2.5 text-[0.92rem] font-extrabold tabular-nums">{`${answered} of ${total} answered`}</p>
        <progress className="block h-3 w-full progress-bar" value={answered} max={total} aria-label="Progress" />
        <QuestionSquares questions={questions} answers={answers} nextOpen={nextOpen} onSquare={onSquare} />
        {ended && (
          <p className="m-0 -mt-2 mb-4.5 flex gap-3.5 text-[0.78rem] font-bold text-ink-soft" aria-hidden="true">
            <span className={`${KEY} before:bg-green-tint`}>Right</span>
            <span className={`${KEY} before:bg-red-tint`}>Wrong</span>
          </p>
        )}
        <KindSwitch kind={kind} onChange={onKindChange} disabled={restarting} />
        {children}
      </aside>
    </>
  );
}

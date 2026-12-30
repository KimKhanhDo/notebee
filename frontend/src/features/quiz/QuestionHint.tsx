import { useState } from "react";
import honeyPot from "../../assets/honey-pot.png";
import type { Question, VocabEntry } from "../../types";
import { BoldText } from "./BoldText";
import { hintLines } from "./hint";
import { sentenceInHint } from "./modes";

export function QuestionHint({ question, word }: { question: Question; word: VocabEntry }) {
  const [shown, setShown] = useState(false);
  return (
    <div className="-mt-1.5 mb-4">
      <button
        type="button"
        className="group inline-flex cursor-pointer items-end gap-1.25 rounded-[6px] border-none bg-transparent py-0.75 pr-1 pl-0 [font-family:inherit] text-[0.88rem] leading-none font-extrabold text-honey-ink"
        aria-expanded={shown}
        onClick={() => setShown((s) => !s)}
      >
        <img
          className="block size-5 origin-[50%_90%] transition-[transform] duration-300 group-hover:[transform:rotate(-12deg)]"
          src={honeyPot}
          alt=""
          width="20"
          height="20"
        />
        <span className="pb-px underline decoration-transparent decoration-2 underline-offset-4 transition-[text-decoration-color] duration-200 group-hover:decoration-honey-line group-aria-expanded:decoration-honey-ink">
          Hint
        </span>
      </button>
      {shown && (
        <p className="m-0 mt-2 rounded-sm bg-honey-tint px-3.5 py-2.5 text-[0.92rem] leading-[1.6]" lang="vi">
          {hintLines(question, word).map((line, i) => (
            <span key={i} className="block">
              {line}
            </span>
          ))}
          {sentenceInHint(question) && (
            <span className="mt-1 block" lang="en">
              <BoldText text={question.prompt} />
            </span>
          )}
        </p>
      )}
    </div>
  );
}

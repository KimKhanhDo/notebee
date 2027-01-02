import { useState } from "react";
import { MAX_ANSWER } from "../../../constants/limits";
import { Cross, Tick } from "./marks";
import type { AnswerState } from "./run";

// 16px on a touch screen, or iPhone Safari zooms in on the box. No Enter sign there, so less room for it.
const BOX =
  "h-10.5 w-full rounded-sm pr-30 pl-3.5 text-[0.98rem] placeholder:font-bold placeholder:tracking-[0.12em] placeholder:text-[color-mix(in_srgb,var(--ink-soft)_85%,transparent)] pointer-coarse:text-base [@media(hover:none)_and_(pointer:coarse)]:pr-11";

// "!": the ring of ":focus-visible" in base.css is outside Tailwind's layers and would hide the box's line.
const LOOK = {
  open: "bg-field font-semibold text-ink shadow-[inset_0_0_0_1px_var(--rule)] focus-visible:shadow-[inset_0_0_0_1px_var(--blue)]!",
  right: "bg-green-tint font-bold text-green-tick shadow-[inset_0_0_0_1px_var(--green-tick)]!",
  wrong:
    "bg-red-tint font-semibold text-red-pen line-through decoration-[1.5px] shadow-[inset_0_0_0_1px_var(--red-pen)]!",
};

const MARK_PLACE = "absolute top-1/2 right-3.5 [transform:translateY(-50%)]";

interface Props {
  letterBoxes: string; // shown faded in the empty box
  answer: AnswerState | undefined;
  onAnswer: (text: string) => void;
}

export function TypedAnswer({ letterBoxes, answer, onAnswer }: Props) {
  const [text, setText] = useState("");
  const state = !answer ? "open" : answer.correct ? "right" : "wrong";
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!answer && text.trim()) onAnswer(text.trim());
      }}
    >
      <label className="block">
        <span className="mb-1.5 block text-[0.82rem] font-extrabold text-ink-soft">Your answer</span>
        <span className="relative block">
          <input
            type="text"
            className={`${BOX} ${LOOK[state]}`}
            value={answer ? answer.userAnswer : text}
            placeholder={letterBoxes}
            maxLength={MAX_ANSWER}
            readOnly={!!answer}
            onChange={(e) => setText(e.target.value)}
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="done"
          />
          {!answer && !text && (
            <span
              className="pointer-events-none absolute top-1/2 right-3 flex [transform:translateY(-50%)] items-center gap-1.5 text-[0.78rem] font-bold text-ink-soft [@media(hover:none)_and_(pointer:coarse)]:hidden"
              aria-hidden="true"
            >
              Press{" "}
              <kbd className="rounded-[7px] bg-blue-tint px-2 py-0.5 [font-family:inherit] font-extrabold text-blue-ink">
                Enter
              </kbd>
            </span>
          )}
          {answer && (answer.correct ? <Tick className={MARK_PLACE} /> : <Cross className={MARK_PLACE} />)}
        </span>
      </label>
    </form>
  );
}

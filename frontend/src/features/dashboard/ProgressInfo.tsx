import { useId, useRef, useState } from "react";
import { Icon } from "../../components/Icon";
import { useEscape } from "../../components/useEscape";
import { useOutside } from "../../components/useOutside";

const MEANINGS: [string, string][] = [
  ["Studied lessons", "lessons where you finished at least one quiz. Reviews don't count."],
  ["Learned words", "words you got right on 2 different days, at least once by typing."],
  ["Answers, last 7 days", "how many questions you answered each day, today included."],
];

export function ProgressInfo() {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const cardId = useId();

  useOutside(box, open, () => setOpen(false));

  useEscape(open, () => {
    setOpen(false);
    button.current?.focus();
  });

  return (
    <div ref={box}>
      <button
        type="button"
        ref={button}
        className="grid size-9 cursor-pointer place-items-center rounded-pill text-ink-soft transition-[background-color,color] duration-150 hover:bg-blue-tint hover:text-blue-ink aria-expanded:bg-blue-tint aria-expanded:text-blue-ink [&_svg]:size-6"
        aria-label="What these numbers mean"
        aria-expanded={open}
        aria-controls={cardId}
        onClick={() => setOpen((o) => !o)}
      >
        {/* At its own size, 24px, the icon's 2px line stays sharp. */}
        <Icon name="info" />
      </button>
      <div
        className="absolute top-16 left-4 z-3 w-[min(380px,calc(100%-32px))] rounded-(--radius) bg-paper px-4.5 py-4 shadow-card"
        id={cardId}
        hidden={!open}
      >
        {MEANINGS.map(([name, meaning]) => (
          <p key={name} className="mb-2.5 text-sm leading-normal last:mb-0">
            <strong className="text-blue-ink">{name}:</strong> {meaning}
          </p>
        ))}
      </div>
    </div>
  );
}

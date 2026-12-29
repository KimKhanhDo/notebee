// The (i) beside "My progress" (screens.md, S5 "Layout"): a small card that says what each number
// means. A second press, a press outside the card or Escape closes it.
import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "../../components/Icon";

const MEANINGS: [string, string][] = [
  ["Studied lessons", "lessons where you finished at least one quiz. Reviews don't count."],
  ["Learned words", "words you got right the last 2 times."],
  ["Answers, last 7 days", "how many questions you answered each day, today included."],
];

export function ProgressInfo() {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const cardId = useId();

  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => {
      if (!(e.target instanceof Node && box.current?.contains(e.target))) setOpen(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("focusin", away);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("focusin", away);
      document.removeEventListener("keydown", key);
    };
  }, [open]);

  return (
    <div ref={box}>
      <button
        type="button"
        ref={button}
        className="grid size-9 cursor-pointer place-items-center rounded-pill border-0 bg-transparent p-0 text-ink-soft transition-[background-color,color] duration-150 hover:bg-blue-tint hover:text-blue-ink aria-expanded:bg-blue-tint aria-expanded:text-blue-ink [&_svg]:size-6"
        aria-label="What these numbers mean"
        aria-expanded={open}
        aria-controls={cardId}
        onClick={() => setOpen((o) => !o)}
      >
        {/* At its own size (24px) the 2px line falls on whole pixels and stays sharp (agreed on 26/12). */}
        <Icon name="info" />
      </button>
      {/* Opens under the heading, over the numbers. */}
      <div
        className="absolute top-16 left-4 z-3 w-[min(380px,calc(100%-32px))] rounded-(--radius) bg-paper px-4.5 py-4 shadow-card"
        id={cardId}
        hidden={!open}
      >
        {MEANINGS.map(([name, meaning]) => (
          <p key={name} className="mt-0 mb-2.5 text-sm leading-normal last:mb-0">
            <strong className="text-blue-ink">{name}:</strong> {meaning}
          </p>
        ))}
      </div>
    </div>
  );
}

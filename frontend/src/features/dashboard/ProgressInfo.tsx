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
    <div className="progress-info" ref={box}>
      <button
        type="button"
        ref={button}
        className="progress-info__button"
        aria-label="What these numbers mean"
        aria-expanded={open}
        aria-controls={cardId}
        onClick={() => setOpen((o) => !o)}
      >
        <Icon name="info" />
      </button>
      <div className="progress-info__card" id={cardId} hidden={!open}>
        {MEANINGS.map(([name, meaning]) => (
          <p key={name}>
            <strong>{name}:</strong> {meaning}
          </p>
        ))}
      </div>
    </div>
  );
}

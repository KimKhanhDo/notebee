// S2 "Other ways" (S2-AC7): three rows in one card on the right, Transcript (pasted text), Upload PDF and Word
// list (no transcript), working as tabs; the chosen way's box takes the place of the link in the card.
// Arrow keys, Home and End move between the cards.
import { useRef, useState, type KeyboardEvent } from "react";
import type { OtherWay, TranscriptDraft } from "./create";
import { panelId, tabId, WAYS } from "./ways";

// Under the pointer: a paler blue than the chosen row, so the two never look alike.
const PALER = "hover:bg-[color-mix(in_srgb,var(--blue-tint)_50%,transparent)]";

interface Props {
  id: string; // shared with WayPanel, which the cards control
  transcript: TranscriptDraft;
  onChoose: (way: OtherWay) => void;
  nudge: boolean; // after "Could not read this page": outline the two ways the message names
}

export function OtherWayCards({ id, transcript, onChoose, nudge }: Props) {
  const cards = useRef<(HTMLButtonElement | null)[]>([]);
  const chosen = transcript.otherWay ? transcript.tab : undefined;
  const [focusAt, setFocusAt] = useState(0); // the card Tab reaches while no way is chosen

  // Once a way is chosen, the arrow keys choose the next one too; before that they only move between
  // the cards, and Enter or Space chooses one.
  function onKeyDown(e: KeyboardEvent, i: number) {
    const last = WAYS.length - 1;
    const next = {
      ArrowDown: i === last ? 0 : i + 1,
      ArrowRight: i === last ? 0 : i + 1,
      ArrowUp: i === 0 ? last : i - 1,
      ArrowLeft: i === 0 ? last : i - 1,
      Home: 0,
      End: last,
    }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    if (chosen) onChoose(WAYS[next].value);
    else setFocusAt(next);
    cards.current[next]?.focus();
  }

  return (
    <section aria-labelledby={`${id}-other-ways`}>
      <h2 id={`${id}-other-ways`} className="my-1 text-[1.05rem] font-extrabold text-ink-soft">
        Other ways
      </h2>
      <p className="mt-0 mb-3 text-[0.85rem] text-ink-soft">When the page cannot be read, or there is no page.</p>
      <div
        role="tablist"
        aria-labelledby={`${id}-other-ways`}
        aria-orientation="vertical"
        className="flex flex-col gap-0.5 rounded-(--radius) bg-paper p-1.5 shadow-paper"
      >
        {WAYS.map((w, i) => {
          const selected = chosen === w.value;
          const nudged = nudge && !chosen && w.value !== "NONE";
          const look = selected
            ? "bg-blue-tint"
            : nudged
              ? `bg-blue-tint shadow-[inset_0_0_0_1.5px_var(--blue)] ${PALER}`
              : `bg-transparent ${PALER}`;
          return (
            <button
              key={w.value}
              ref={(el) => {
                cards.current[i] = el;
              }}
              type="button"
              role="tab"
              id={tabId(id, w.value)}
              aria-selected={selected}
              aria-controls={selected ? panelId(id) : undefined}
              aria-labelledby={`${tabId(id, w.value)}-name`}
              aria-describedby={`${tabId(id, w.value)}-about`}
              tabIndex={(chosen ? selected : i === focusAt) ? 0 : -1}
              className={`flex w-full cursor-pointer items-center gap-3 rounded-[14px] border-0 px-3 py-2.5 text-left [font-family:inherit] text-[length:inherit] leading-[inherit] text-ink transition-[background-color,box-shadow] ${look}`}
              onClick={() => onChoose(w.value)}
              onKeyDown={(e) => onKeyDown(e, i)}
              onFocus={() => setFocusAt(i)}
            >
              <span className="grid flex-none place-items-center text-blue [&_svg]:size-4.5">{w.icon}</span>
              <span className="flex min-w-0 flex-col">
                <span
                  id={`${tabId(id, w.value)}-name`}
                  className={`text-[0.95rem] font-extrabold ${selected ? "text-blue-ink" : ""}`}
                >
                  {w.label}
                </span>
                <span id={`${tabId(id, w.value)}-about`} className="text-[0.8rem] leading-[1.35] text-ink-soft">
                  {w.about}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

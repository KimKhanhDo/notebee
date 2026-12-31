import { useEffect, useId, useRef, type ReactNode } from "react";
import { useEscape } from "./useEscape";

// 76px puts the card just above the phone's bottom bar.
const CARD =
  "fixed right-4 bottom-[calc(76px+env(safe-area-inset-bottom))] left-4 rounded-(--radius) bg-paper shadow-card";

const DIM = "bg-scrim/30 backdrop-blur-[2.5px]";
// On a wide screen the card leaves the bottom bar's place for the middle.
const MIDDLE = "md:top-1/2 md:right-auto md:bottom-auto md:left-1/2 md:-translate-x-1/2 md:-translate-y-1/2";

// In a window too low for the card, such as a phone held sideways.
const SCROLLS = "max-h-[calc(100dvh-92px-env(safe-area-inset-bottom))] overflow-y-auto md:max-h-[calc(100dvh-32px)]";

const PLACE = {
  // z 9 and 11: the bottom bar (z 10) stays undimmed and usable.
  aboveBar: {
    scrim: `z-9 ${DIM} md:hidden`,
    layer: "z-11",
    card: "px-5 pt-5 pb-4 md:hidden",
    title: "mb-1 text-lg font-bold",
    text: "mb-4 text-ink-soft",
  },
  centred: {
    scrim: `z-20 ${DIM}`,
    layer: "z-21",
    card: `${SCROLLS} px-7 py-6 text-center wrap-break-word md:w-95 ${MIDDLE}`,
    title: "mb-1.5 text-lg font-bold",
    text: "mx-auto mb-5 max-w-[32ch] text-ink-soft",
  },
  wide: {
    scrim: `z-20 ${DIM}`,
    layer: "z-21",
    card: `${SCROLLS} px-5 pt-5 pb-4 md:w-120 md:px-6 md:pt-6 md:pb-5 ${MIDDLE}`,
    title: "mb-4 text-lg font-black",
    text: "mb-4 text-ink-soft",
  },
};

interface Props {
  place: keyof typeof PLACE;
  role: "dialog" | "alertdialog";
  title: string;
  text?: ReactNode;
  picture?: ReactNode;
  // The caller gives the focus back.
  onClose: () => void;
  children: ReactNode;
}

export function OverlayCard({ place, role, title, text, picture, onClose, children }: Props) {
  const id = useId();
  const card = useRef<HTMLDivElement>(null);
  const look = PLACE[place];

  useEffect(() => {
    // Callers put the safe choice first.
    card.current?.querySelector<HTMLElement>("button, input")?.focus();
  }, []);

  useEscape(true, onClose);

  return (
    <>
      <div className={`fixed inset-0 ${look.scrim}`} aria-hidden="true" onClick={onClose} />
      <div
        className={`${CARD} ${look.layer} ${look.card}`}
        role={role}
        aria-labelledby={`${id}-title`}
        aria-describedby={text ? `${id}-text` : undefined}
        ref={card}
      >
        {picture}
        <h2 id={`${id}-title`} className={look.title}>
          {title}
        </h2>
        {text && (
          <div id={`${id}-text`} className={look.text}>
            {text}
          </div>
        )}
        {children}
      </div>
    </>
  );
}

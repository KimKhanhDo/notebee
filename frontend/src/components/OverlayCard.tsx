// A card over the dimmed page, with a title. It opens on the safe choice: the checked one, or else its
// first button. Escape or a press on the dimmed page closes it; the caller gives the focus back.
import { useEffect, useId, useRef, type ReactNode } from "react";

// On a phone every card sits just above the bottom bar, as wide as the page's content.
const CARD =
  "fixed right-4 bottom-[calc(76px+env(safe-area-inset-bottom))] left-4 rounded-(--radius) bg-paper shadow-card";

const BAR_CARD = {
  card: "px-5 pt-5 pb-4 md:hidden",
  text: "mt-0 mb-4 text-ink-soft",
};

const PLACE = {
  // Phone only; the bottom bar (z 10) stays as it is, undimmed and usable.
  aboveBar: { ...BAR_CARD, scrim: "z-9 bg-scrim/28 md:hidden", layer: "z-11", title: "mt-0 mb-1 text-lg" },
  // Phone only; over the bar too, so "Sign out?" cannot open on top of this card.
  coverBar: {
    ...BAR_CARD,
    scrim: "z-11 bg-scrim/28 md:hidden",
    layer: "z-12",
    // "!" because ".dashboard h2", outside Tailwind's layers, would win over these.
    title: "mx-1.5! mt-0! mb-2! text-lg! text-ink!",
  },
  // In the middle of a wide screen too, with the page blurred.
  centred: {
    scrim: "z-20 bg-scrim/30 backdrop-blur-[2.5px]",
    layer: "z-21",
    card: "px-7 py-6 text-center md:top-1/2 md:right-auto md:bottom-auto md:left-1/2 md:w-95 md:-translate-x-1/2 md:-translate-y-1/2",
    title: "mt-0 mb-1.5 text-lg",
    text: "mx-auto mt-0 mb-5 max-w-[32ch] text-ink-soft",
  },
};

interface Props {
  place: keyof typeof PLACE;
  role: "dialog" | "alertdialog";
  title: string;
  text?: string;
  picture?: ReactNode; // above the title
  onClose: () => void;
  children: ReactNode;
}

export function OverlayCard({ place, role, title, text, picture, onClose, children }: Props) {
  const id = useId();
  const card = useRef<HTMLDivElement>(null);
  const look = PLACE[place];

  useEffect(() => {
    card.current?.querySelector<HTMLElement>("input:checked, button")?.focus();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <>
      <div className={`fixed inset-0 ${look.scrim}`} aria-hidden="true" onClick={onClose} />
      <div
        className={`${CARD} ${look.layer} ${look.card}`}
        role={role}
        aria-labelledby={`${id}-title`}
        aria-describedby={text && `${id}-text`}
        ref={card}
      >
        {picture}
        <h2 id={`${id}-title`} className={look.title}>
          {title}
        </h2>
        {text && (
          <p id={`${id}-text`} className={look.text}>
            {text}
          </p>
        )}
        {children}
      </div>
    </>
  );
}

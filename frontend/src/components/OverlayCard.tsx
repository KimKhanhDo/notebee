import { useEffect, useId, useRef, type ReactNode } from "react";

// 76px puts the card just above the phone's bottom bar.
const CARD =
  "fixed right-4 bottom-[calc(76px+env(safe-area-inset-bottom))] left-4 rounded-(--radius) bg-paper shadow-card";

const BAR_CARD = {
  card: "px-5 pt-5 pb-4 md:hidden",
  text: "mt-0 mb-4 text-ink-soft",
};

const PLACE = {
  // z 9 and 11: the bottom bar (z 10) stays undimmed and usable.
  aboveBar: { ...BAR_CARD, scrim: "z-9 bg-scrim/28 md:hidden", layer: "z-11", title: "mt-0 mb-1 text-lg" },
  // Over the bottom bar too, so "Sign out?" cannot open on top of this card.
  coverBar: {
    ...BAR_CARD,
    scrim: "z-11 bg-scrim/28 md:hidden",
    layer: "z-12",
    title: "mx-1.5 mt-0 mb-2 text-lg font-extrabold text-ink",
  },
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
    // The checked choice, or else the first button, so put the safe choice first.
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

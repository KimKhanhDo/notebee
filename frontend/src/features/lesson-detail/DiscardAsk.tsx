// "Discard your changes?" (screens.md, S3 "The lesson owner can also"): asked when "Cancel" would
// drop changed lesson info or notes, or a word form left open. The text names what would be lost. It opens on the safe choice; Escape or a press on the dimmed
// page keeps editing.
import { useEffect, useId, useRef } from "react";
import pencil from "../../assets/pencil.png";

interface Props {
  infoOrNotes: boolean; // lesson info or notes changed
  wordForm: boolean; // a word form is open
  onKeep: () => void;
  onDiscard: () => void;
}

export function lostText(infoOrNotes: boolean, wordForm: boolean): string {
  const lost =
    infoOrNotes && wordForm
      ? "Changes to Lesson info, Notes and the word you are editing will be lost."
      : wordForm
        ? "The word you are editing will be lost."
        : "Changes to Lesson info and Notes will be lost.";
  return `${lost} Words you saved stay saved.`;
}

export function DiscardAsk({ infoOrNotes, wordForm, onKeep, onDiscard }: Props) {
  const id = useId();
  const keep = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    keep.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onKeep();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onKeep]);

  return (
    <>
      <div className="discard-scrim" aria-hidden="true" onClick={onKeep} />
      <div className="discard-ask" role="alertdialog" aria-labelledby={`${id}-title`} aria-describedby={`${id}-text`}>
        <img className="discard-ask__picture" src={pencil} alt="" width={56} height={56} />
        <h2 id={`${id}-title`}>Discard your changes?</h2>
        <p id={`${id}-text`}>{lostText(infoOrNotes, wordForm)}</p>
        <div className="discard-ask__buttons">
          <button type="button" className="button button--quiet" onClick={onKeep} ref={keep}>
            Keep editing
          </button>
          <button type="button" className="button" onClick={onDiscard}>
            Discard
          </button>
        </div>
      </div>
    </>
  );
}

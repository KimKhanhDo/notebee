// "Discard your changes?" (screens.md, S3 "The lesson owner can also"): asked when "Cancel" would
// drop changed lesson info or notes, or a word form left open. The text names what would be lost. It opens on the safe choice; Escape or a press on the dimmed
// page keeps editing.
import pencil from "../../assets/pencil.png";
import { Button } from "../../components/Button";
import { OverlayCard } from "../../components/OverlayCard";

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
  return (
    <OverlayCard
      place="centred"
      role="alertdialog"
      title="Discard your changes?"
      text={lostText(infoOrNotes, wordForm)}
      picture={<img className="mx-auto mt-0 mb-2.5 block size-14" src={pencil} alt="" width={56} height={56} />}
      onClose={onKeep}
    >
      <div className="flex justify-center gap-2.5">
        <Button variant="quiet" size="compact" onClick={onKeep}>
          Keep editing
        </Button>
        <Button size="compact" onClick={onDiscard}>
          Discard
        </Button>
      </div>
    </OverlayCard>
  );
}

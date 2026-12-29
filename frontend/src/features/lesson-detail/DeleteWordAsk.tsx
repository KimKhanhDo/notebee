// "Delete this word?", asked in the word's own row in place of its Edit and Delete buttons.
import { Button } from "../../components/Button";

interface Props {
  term: string;
  deleting: boolean;
  error?: string;
  onDelete: () => void;
  onKeep: () => void;
}

const TEXT = "mx-0 mt-0 mb-0.5 basis-full text-[0.85rem] text-ink-soft";

export function DeleteWordAsk({ term, deleting, error, onDelete, onKeep }: Props) {
  return (
    <div role="group" aria-label={`Delete ${term}?`} className="flex flex-wrap justify-end gap-1.5">
      <p className={TEXT}>Delete "{term}"? Past answers are kept.</p>
      {error && (
        <p className={TEXT} role="alert">
          {error}
        </p>
      )}
      <Button variant="danger" size="small" onClick={onDelete} disabled={deleting}>
        {deleting ? "Deleting..." : "Delete"}
      </Button>
      <Button variant="quiet" size="small" onClick={onKeep} disabled={deleting}>
        Cancel
      </Button>
    </div>
  );
}

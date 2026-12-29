// One word of S3 edit mode's tables: the word with its Edit and Delete buttons, or its form.
// On a phone the type and meaning sit under the word, and the buttons show only their icons.
import type { ReactNode } from "react";
import { Button } from "../../components/Button";
import { Icon } from "../../components/Icon";
import { partOfSpeechLabel } from "../../lib/lesson";
import type { VocabEntry } from "../../types";

// On a phone the line under a word belongs to its row, so the last row keeps it.
const ROW =
  "max-sm:grid max-sm:grid-cols-[1fr_auto] max-sm:gap-x-2.5 max-sm:gap-y-0.5 max-sm:border-b max-sm:border-rule-soft max-sm:py-3";
const PHONE_CELL = "max-sm:block max-sm:border-0 max-sm:p-0";
const CELL_BASE = `border-b border-rule-soft text-left align-middle font-normal ${PHONE_CELL}`;
const CELL = `px-2.5 py-3 ${CELL_BASE}`;
// Out of sight on a phone, still read out.
const PHONE_HIDDEN = "max-sm:absolute max-sm:size-px max-sm:overflow-hidden max-sm:[clip-path:inset(50%)]";

interface Props {
  word: VocabEntry;
  form?: ReactNode; // while this word is being edited
  notInQuiz: boolean;
  busy: boolean; // a form or a question is open somewhere
  deleteAsk?: ReactNode; // while this word's deleting is being asked about
  onEdit: () => void;
  onDelete: () => void;
}

export function WordRow({ word, form, notInQuiz, busy, deleteAsk, onEdit, onDelete }: Props) {
  if (form)
    return (
      <tr className={ROW}>
        <td colSpan={4} className={`px-0 py-1 max-sm:col-span-full ${CELL_BASE}`}>
          {form}
        </td>
      </tr>
    );

  return (
    <tr className={ROW}>
      <th scope="row" className={CELL}>
        <span className="flex flex-wrap items-center gap-2 font-read">
          <strong className="font-extrabold">{word.term}</strong>
          {notInQuiz && (
            <span className="inline-flex items-center gap-1.5 rounded-pill bg-rule-soft px-2.5 py-[3px] text-[0.78rem] font-extrabold whitespace-nowrap text-ink-soft [&_svg]:size-[13px]">
              <Icon name="clock" />
              Not in quiz yet
            </span>
          )}
        </span>
      </th>
      <td className={`${CELL} text-ink-soft`}>{partOfSpeechLabel(word.partOfSpeech)}</td>
      <td className={CELL} lang="vi">
        {word.meaning}
      </td>
      <td className={`${CELL} max-sm:col-start-2 max-sm:row-[1/span_3] max-sm:self-center`}>
        {deleteAsk ?? (
          <>
            <Button variant="quiet" size="small" aria-label={`Edit ${word.term}`} disabled={busy} onClick={onEdit}>
              <Icon name="edit" />
              <span className={PHONE_HIDDEN}>Edit</span>
            </Button>
            <Button
              variant="dangerQuiet"
              size="small"
              className="ml-1.5"
              aria-label={`Delete ${word.term}`}
              disabled={busy}
              onClick={onDelete}
            >
              <Icon name="trash" />
              <span className={PHONE_HIDDEN}>Delete</span>
            </Button>
          </>
        )}
      </td>
    </tr>
  );
}

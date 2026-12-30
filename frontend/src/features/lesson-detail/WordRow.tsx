import type { ReactNode } from "react";
import { Button } from "../../components/Button";
import { Icon } from "../../components/Icon";
import { partOfSpeechLabel } from "../../lib/lesson";
import type { VocabEntry } from "../../types";
import { CELL, CELL_BASE, PHONE_HIDDEN, ROW } from "./vocabTable";

// On a phone the type and meaning sit under the word, and the buttons show only their icons. The line
// under a word belongs to its row there, so the last row keeps it.
const PHONE_ROW = `${ROW} max-sm:gap-x-2.5 max-sm:gap-y-0.5`;
const MIDDLE_CELL = `${CELL} align-middle`;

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
      <tr className={PHONE_ROW}>
        <td colSpan={4} className={`px-0 py-1 align-middle max-sm:col-span-full ${CELL_BASE}`}>
          {form}
        </td>
      </tr>
    );

  return (
    <tr className={PHONE_ROW}>
      <th scope="row" className={MIDDLE_CELL}>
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
      <td className={`${MIDDLE_CELL} text-ink-soft`}>{partOfSpeechLabel(word.partOfSpeech)}</td>
      <td className={MIDDLE_CELL} lang="vi">
        {word.meaning}
      </td>
      <td className={`${MIDDLE_CELL} max-sm:col-start-2 max-sm:row-[1/span_3] max-sm:self-center`}>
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

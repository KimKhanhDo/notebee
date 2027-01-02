import { useId, useState, type SubmitEvent } from "react";
import { BOX_LABEL, FieldError, SelectBox, TextInput } from "../../../components/TextFields";
import { MAX_DETAIL, MAX_GROUP_NAME, MAX_TERM } from "../../../constants/limits";
import { PARTS_OF_SPEECH, partOfSpeechLabel } from "../../../lib/partOfSpeech";
import type { VocabEntry, VocabInput } from "../../../types";
import { Button } from "../../../components/Button";
import { startingFields, toVocabInput, type WordFields } from "./wordFields";

interface Props {
  word?: VocabEntry; // absent when adding
  groups: string[];
  withLessonExample: boolean;
  ready: boolean; // the lesson has its quiz
  saving: boolean;
  error?: string;
  onSave: (input: VocabInput) => void;
  onCancel: () => void;
}

export function WordForm({ word, groups, withLessonExample, ready, saving, error, onSave, onCancel }: Props) {
  const id = useId();
  const [fields, setFields] = useState(() => startingFields(word, groups));
  const change = (changed: Partial<WordFields>) => setFields((f) => ({ ...f, ...changed }));

  function submit(e: SubmitEvent) {
    e.preventDefault();
    onSave(toVocabInput(fields, withLessonExample));
  }

  return (
    <form
      className="mt-2 mb-2.5 grid grid-cols-[repeat(auto-fit,minmax(13rem,1fr))] gap-3.5 rounded-[16px] bg-paper p-4.5 shadow-[inset_0_0_0_2px_var(--blue),0_8px_24px_-14px_rgb(31_42_68/0.35)] [&>[role=alert]]:col-span-full [&>[role=alert]]:m-0"
      onSubmit={submit}
      aria-label={word ? `Edit ${word.term}` : "New word"}
    >
      <p className="col-span-full font-black" aria-hidden="true">
        {word ? `Edit "${word.term}"` : "New word"}
      </p>
      <label className={BOX_LABEL}>
        Word / phrase
        <TextInput
          value={fields.term}
          maxLength={MAX_TERM}
          onChange={(e) => change({ term: e.target.value })}
          required
        />
      </label>
      <label className={BOX_LABEL}>
        Word type
        <SelectBox
          value={fields.partOfSpeech}
          onChange={(e) => {
            const chosen = PARTS_OF_SPEECH.find((p) => p === e.target.value);
            if (chosen) change({ partOfSpeech: chosen });
          }}
        >
          {PARTS_OF_SPEECH.map((p) => (
            <option key={p} value={p}>
              {partOfSpeechLabel(p)}
            </option>
          ))}
        </SelectBox>
      </label>
      <label className={BOX_LABEL}>
        Meaning
        <TextInput
          value={fields.meaning}
          maxLength={MAX_DETAIL}
          lang="vi"
          onChange={(e) => change({ meaning: e.target.value })}
          required
        />
      </label>
      {withLessonExample && (
        <label className={BOX_LABEL}>
          Example from the lesson (optional)
          <TextInput
            value={fields.exampleFromLesson}
            maxLength={MAX_DETAIL}
            onChange={(e) => change({ exampleFromLesson: e.target.value })}
          />
        </label>
      )}
      <label className={BOX_LABEL}>
        Extra example
        <TextInput
          value={fields.exampleExtra}
          maxLength={MAX_DETAIL}
          onChange={(e) => change({ exampleExtra: e.target.value })}
          required
        />
      </label>
      <label className={BOX_LABEL}>
        Group
        <TextInput
          value={fields.groupName}
          maxLength={MAX_GROUP_NAME}
          list={`${id}-groups`}
          onChange={(e) => change({ groupName: e.target.value })}
          required
        />
        <datalist id={`${id}-groups`}>
          {groups.map((g) => (
            <option key={g} value={g} />
          ))}
        </datalist>
      </label>
      {error && <FieldError alert>{error}</FieldError>}
      <div className="col-span-full flex flex-wrap items-center gap-2.5">
        <Button type="submit" disabled={saving}>
          {saving ? "Saving..." : word ? "Save word" : "Add word"}
        </Button>
        <Button variant="quiet" onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
        {ready && (
          <span className="ml-auto text-[0.85rem] text-ink-soft max-sm:ml-0">
            A changed word stays out of the quiz until you press Done.
          </span>
        )}
      </div>
    </form>
  );
}

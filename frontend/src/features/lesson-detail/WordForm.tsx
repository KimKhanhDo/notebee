// Add or edit one word in S3 edit mode.
import { useId, useState, type SubmitEvent } from "react";
import { BOX_LABEL, FieldError, SelectBox, TextInput } from "../../components/TextFields";
import { PARTS_OF_SPEECH, partOfSpeechLabel } from "../../lib/partOfSpeech";
import type { PartOfSpeech, VocabEntry, VocabInput } from "../../types";
import { Button } from "../../components/Button";

interface Props {
  word?: VocabEntry; // absent when adding
  groups: string[]; // existing group names, suggested
  withLessonExample: boolean; // the lesson has a transcript
  ready: boolean; // the lesson has its quiz: Done makes questions for changed words
  saving: boolean;
  error?: string;
  onSave: (input: VocabInput) => void;
  onCancel: () => void;
}

export function WordForm({ word, groups, withLessonExample, ready, saving, error, onSave, onCancel }: Props) {
  const id = useId();
  const [term, setTerm] = useState(word?.term ?? "");
  const [partOfSpeech, setPartOfSpeech] = useState<PartOfSpeech>(word?.partOfSpeech ?? "NOUN");
  const [meaning, setMeaning] = useState(word?.meaning ?? "");
  const [exampleFromLesson, setExampleFromLesson] = useState(word?.exampleFromLesson ?? "");
  const [exampleExtra, setExampleExtra] = useState(word?.exampleExtra ?? "");
  const [groupName, setGroupName] = useState(word?.groupName ?? groups[groups.length - 1] ?? "");

  function submit(e: SubmitEvent) {
    e.preventDefault();
    onSave({
      term: term.trim(),
      partOfSpeech,
      meaning: meaning.trim(),
      exampleExtra: exampleExtra.trim(),
      groupName: groupName.trim(),
      ...(withLessonExample && exampleFromLesson.trim() ? { exampleFromLesson: exampleFromLesson.trim() } : {}),
    });
  }

  return (
    <form
      // A blue outline: it takes the place of its row.
      className="mx-0 mt-2 mb-2.5 grid grid-cols-[repeat(auto-fit,minmax(13rem,1fr))] gap-3.5 rounded-[16px] bg-paper p-4.5 shadow-[inset_0_0_0_2px_var(--blue),0_8px_24px_-14px_rgb(31_42_68/0.35)] [&>[role=alert]]:col-span-full [&>[role=alert]]:m-0"
      onSubmit={submit}
      aria-label={word ? `Edit ${word.term}` : "New word"}
    >
      <p className="col-span-full m-0 font-black" aria-hidden="true">
        {word ? `Edit "${word.term}"` : "New word"}
      </p>
      <label className={BOX_LABEL}>
        Word / phrase
        <TextInput value={term} onChange={(e) => setTerm(e.target.value)} required />
      </label>
      <label className={BOX_LABEL}>
        Word type
        <SelectBox
          value={partOfSpeech}
          onChange={(e) => {
            const chosen = PARTS_OF_SPEECH.find((p) => p === e.target.value);
            if (chosen) setPartOfSpeech(chosen);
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
        <TextInput value={meaning} lang="vi" onChange={(e) => setMeaning(e.target.value)} required />
      </label>
      {withLessonExample && (
        <label className={BOX_LABEL}>
          Example from the lesson (optional)
          <TextInput value={exampleFromLesson} onChange={(e) => setExampleFromLesson(e.target.value)} />
        </label>
      )}
      <label className={BOX_LABEL}>
        Extra example
        <TextInput value={exampleExtra} onChange={(e) => setExampleExtra(e.target.value)} required />
      </label>
      <label className={BOX_LABEL}>
        Group
        <TextInput value={groupName} list={`${id}-groups`} onChange={(e) => setGroupName(e.target.value)} required />
        <datalist id={`${id}-groups`}>
          {groups.map((g) => (
            <option key={g} value={g} />
          ))}
        </datalist>
      </label>
      {error && <FieldError alert>{error}</FieldError>}
      <div className="col-span-full m-0 flex flex-wrap items-center gap-2.5">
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

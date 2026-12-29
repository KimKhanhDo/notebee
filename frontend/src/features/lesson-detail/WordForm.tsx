// Add or edit one word in S3 edit mode.
import { useId, useState, type SubmitEvent } from "react";
import { FieldError, SelectBox, TextInput } from "../../components/TextFields";
import { PARTS_OF_SPEECH, partOfSpeechLabel } from "../../lib/lesson";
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
    <form className="word-form" onSubmit={submit} aria-label={word ? `Edit ${word.term}` : "New word"}>
      <p className="word-form__title" aria-hidden="true">
        {word ? `Edit "${word.term}"` : "New word"}
      </p>
      <label className="word-form__term">
        Word / phrase
        <TextInput value={term} onChange={(e) => setTerm(e.target.value)} required />
      </label>
      <label>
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
      <label>
        Meaning
        <TextInput value={meaning} lang="vi" onChange={(e) => setMeaning(e.target.value)} required />
      </label>
      {withLessonExample && (
        <label>
          Example from the lesson (optional)
          <TextInput value={exampleFromLesson} onChange={(e) => setExampleFromLesson(e.target.value)} />
        </label>
      )}
      <label>
        Extra example
        <TextInput value={exampleExtra} onChange={(e) => setExampleExtra(e.target.value)} required />
      </label>
      <label className="word-form__group">
        Group
        <TextInput value={groupName} list={`${id}-groups`} onChange={(e) => setGroupName(e.target.value)} required />
        <datalist id={`${id}-groups`}>
          {groups.map((g) => (
            <option key={g} value={g} />
          ))}
        </datalist>
      </label>
      {error && <FieldError alert>{error}</FieldError>}
      <div className="word-form__actions">
        <Button type="submit" disabled={saving}>
          {saving ? "Saving..." : word ? "Save word" : "Add word"}
        </Button>
        <Button variant="quiet" onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
        {ready && <span className="word-form__note">A changed word stays out of the quiz until you press Done.</span>}
      </div>
    </form>
  );
}

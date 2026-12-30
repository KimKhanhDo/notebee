import type { VocabEntry, VocabInput } from "../../../types";

export type WordFields = Required<VocabInput>;

export const startingFields = (word: VocabEntry | undefined, groups: string[]): WordFields => ({
  term: word?.term ?? "",
  partOfSpeech: word?.partOfSpeech ?? "NOUN",
  meaning: word?.meaning ?? "",
  exampleFromLesson: word?.exampleFromLesson ?? "",
  exampleExtra: word?.exampleExtra ?? "",
  groupName: word?.groupName ?? groups[groups.length - 1] ?? "",
});

export function toVocabInput(fields: WordFields, withLessonExample: boolean): VocabInput {
  const exampleFromLesson = fields.exampleFromLesson.trim();
  return {
    term: fields.term.trim(),
    partOfSpeech: fields.partOfSpeech,
    meaning: fields.meaning.trim(),
    exampleExtra: fields.exampleExtra.trim(),
    groupName: fields.groupName.trim(),
    ...(withLessonExample && exampleFromLesson ? { exampleFromLesson } : {}),
  };
}

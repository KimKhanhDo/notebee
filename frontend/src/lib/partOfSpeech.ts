import type { PartOfSpeech } from "../types";

// Word type (part-of-speech) labels, in English as in an English-English dictionary, so the
// learner gets used to them. Everything else that helps the learner stays in the native language.
const PART_OF_SPEECH_LABELS: Record<PartOfSpeech, string> = {
  NOUN: "Noun",
  VERB: "Verb",
  ADJECTIVE: "Adjective",
  ADVERB: "Adverb",
  NOUN_PHRASE: "Noun phrase",
  VERB_PHRASE: "Verb phrase",
  PHRASAL_VERB: "Phrasal verb",
  IDIOM: "Idiom",
  EXPRESSION: "Expression",
};

const isPartOfSpeech = (key: string): key is PartOfSpeech => key in PART_OF_SPEECH_LABELS;
export const PARTS_OF_SPEECH = Object.keys(PART_OF_SPEECH_LABELS).filter(isPartOfSpeech);

export function partOfSpeechLabel(pos: PartOfSpeech): string {
  return PART_OF_SPEECH_LABELS[pos];
}

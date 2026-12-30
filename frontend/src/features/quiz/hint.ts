// The 💡 hint for a question, worked out from the word (screens.md, "Worked out by the frontend, not stored").
// In Vietnamese. It never gives away the answer: no meaning when the meaning is shown or is the answer,
// no word count when the word itself is shown. A typed question's answer box already shows the letter
// boxes, so its hint gives the first letters instead of the word count.
import { partOfSpeechLabel } from "../../lib/partOfSpeech";
import type { Question, QuestionType, VocabEntry } from "../../types";
import { isTyped } from "./modes";

// The word is hidden among options (a blank to fill or a word to choose), so its length helps.
const WORD_HIDDEN: QuestionType[] = ["MCQ_FILL", "NATIVE_TO_EN_CHOICE"];
// The meaning is neither on screen nor the answer, so it can be a hint.
const MEANING_HELPS: QuestionType[] = ["FILL_TYPING", "MCQ_FILL", "MCQ_SITUATION", "MCQ_CORRECT_USAGE"];

const words = (text: string) => text.trim().split(/\s+/).filter(Boolean);

export const wordCount = (text: string) => words(text).length;

// The letter boxes shown in a typed question's answer box: each letter is a "_", words are further apart, and
// punctuation stays. "fill a void" -> "_ _ _ _   _   _ _ _ _", "can't" -> "_ _ _'_".
export const letterBlanks = (answer: string) =>
  words(answer)
    .map((w) =>
      Array.from(w) // by code point, so a letter outside the basic plane stays whole
        .map((c) => (/[\p{L}\p{N}]/u.test(c) ? "_" : c))
        .reduce((out, c) => out + (out.endsWith("_") && c === "_" ? " _" : c), ""),
    )
    .join("   ");

// "joined in" -> "j... i...": the first letter of each word.
const firstLetters = (answer: string) =>
  words(answer)
    .map((w) => `${Array.from(w)[0]}...`)
    .join(" ");

// Lines of the hint, e.g. ["Phrasal verb · 2 từ", "Nghĩa: tham gia cùng"].
export function hintLines(question: Question, word: VocabEntry): string[] {
  const label = partOfSpeechLabel(word.partOfSpeech);
  const lines = [WORD_HIDDEN.includes(question.type) ? `${label} · ${wordCount(question.answer)} từ` : label];
  if (MEANING_HELPS.includes(question.type)) lines.push(`Nghĩa: ${word.meaning}`);
  if (isTyped(question)) lines.push(`Bắt đầu bằng: ${firstLetters(question.answer)}`);
  return lines;
}

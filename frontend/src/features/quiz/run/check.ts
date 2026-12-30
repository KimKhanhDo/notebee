import type { Question } from "../../../types";
import { isTyped, sentenceInHint } from "../modes";

const normalise = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ").replace(/[‘’]/g, "'");

// `term` is the word as listed. It counts where the sentence is only in the hint: "run late" for
// "running late" (screens.md, "Kinds of questions").
export function isCorrect(question: Question, given: string, term?: string): boolean {
  if (!isTyped(question)) return given === question.answer;
  const typed = normalise(given);
  const right = [question.answer, ...(question.acceptedAnswers ?? [])];
  if (term && sentenceInHint(question)) right.push(term);
  return right.some((a) => normalise(a) === typed);
}

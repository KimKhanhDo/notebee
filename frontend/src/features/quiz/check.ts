// Is an answer right? (screens.md, "Kinds of questions"). A tapped option must be the answer.
// A typed answer must be spelt right, but case, extra spaces and curly or straight apostrophes do
// not matter, and any of the question's accepted answers counts. When the sentence is only in the
// hint ("Meaning to word"), the word as listed (`term`) counts too: "run late" for "running late".
import type { Question } from "../../types";
import { isTyped, sentenceInHint } from "./modes";

const normalise = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ").replace(/[‘’]/g, "'");

export function isCorrect(question: Question, given: string, term?: string): boolean {
  if (!isTyped(question)) return given === question.answer;
  const typed = normalise(given);
  const right = [question.answer, ...(question.acceptedAnswers ?? [])];
  if (term && sentenceInHint(question)) right.push(term);
  return right.some((a) => normalise(a) === typed);
}

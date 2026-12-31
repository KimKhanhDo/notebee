import { FILL_IN_TYPES } from "../../constants/questionTypes";
import type { Question, QuestionType, QuizMode } from "../../types";

export const isTyped = (question: Question) => FILL_IN_TYPES.includes(question.type);

// The English sentence is only in the 💡 hint, so that the word is recalled from its meaning.
const MEANING_TO_WORD: QuestionType[] = ["NATIVE_TO_EN_TYPING", "NATIVE_TO_EN_CHOICE"];
export const sentenceInHint = (question: Question) => MEANING_TO_WORD.includes(question.type);

export const QUIZ_KINDS: { value: QuizMode; label: string }[] = [
  { value: "MIXED", label: "Mixed" },
  { value: "MULTIPLE_CHOICE", label: "Multiple choice" },
  { value: "FILL_IN", label: "Fill-in" },
];

export const DEFAULT_KIND: QuizMode = "MIXED";

export const isQuizMode = (s: unknown): s is QuizMode => QUIZ_KINDS.some((k) => k.value === s);

export const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  FILL_TYPING: "Fill the gap: type it",
  NATIVE_TO_EN_TYPING: "Type the word",
  MCQ_FILL: "Fill the gap",
  EN_TO_NATIVE: "Word to meaning",
  NATIVE_TO_EN_CHOICE: "Meaning to word",
  CONTEXT_MEANING: "Meaning in context",
  MCQ_SITUATION: "Which fits the situation?",
  MCQ_CORRECT_USAGE: "Which sentence is right?",
};

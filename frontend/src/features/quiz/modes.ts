// Kinds of questions and the question types in each (screens.md, "Kinds of questions").
import type { Question, QuestionType, QuizMode } from "../../types";

// Typed answers.
export const FILL_IN_TYPES: QuestionType[] = ["FILL_TYPING", "NATIVE_TO_EN_TYPING"];

export const isTyped = (question: Question) => FILL_IN_TYPES.includes(question.type);

// "Meaning to word": the card shows only the native meaning, and the English sentence moves into
// the 💡 hint, so the learner recalls the word from its meaning.
const MEANING_TO_WORD: QuestionType[] = ["NATIVE_TO_EN_TYPING", "NATIVE_TO_EN_CHOICE"];
export const sentenceInHint = (question: Question) => MEANING_TO_WORD.includes(question.type);

// Tapped answers: 4 options.
export const CHOICE_TYPES: QuestionType[] = [
  "MCQ_FILL",
  "EN_TO_NATIVE",
  "NATIVE_TO_EN_CHOICE",
  "CONTEXT_MEANING",
  "MCQ_SITUATION",
  "MCQ_CORRECT_USAGE",
];

// How many questions of each group one word gets in a run.
export const PER_WORD: Record<QuizMode, { fillIn: number; choice: number }> = {
  MULTIPLE_CHOICE: { fillIn: 0, choice: 3 },
  FILL_IN: { fillIn: 2, choice: 0 },
  MIXED: { fillIn: 1, choice: 2 },
};

export const QUIZ_KINDS: { value: QuizMode; label: string }[] = [
  { value: "MIXED", label: "Mixed" },
  { value: "MULTIPLE_CHOICE", label: "Multiple choice" },
  { value: "FILL_IN", label: "Fill-in" },
];

// S4 opens in Mixed.
export const DEFAULT_KIND: QuizMode = "MIXED";

export const isQuizMode = (s: unknown): s is QuizMode => QUIZ_KINDS.some((k) => k.value === s);

// The name of each question type on its card, in plain words (screens.md, "Type names").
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

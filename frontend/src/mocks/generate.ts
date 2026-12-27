// Stand-in for AI call 2 (question generation) in the mock phase. Produces one
// question per type from the word's own data so new and edited words show up in
// quizzes. Quality is not the point: real questions come from the AI in P5.
import type { Lesson, Question, QuestionType, VocabEntry } from "../types";
import { newId, now } from "./db";

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function blankOut(sentence: string, term: string): string {
  const re = new RegExp(escape(term), "i");
  return re.test(sentence) ? sentence.replace(re, "___") : `___ (mock: example does not contain "${term}")`;
}

// The word's value plus 3 values from other words, padded if the lesson is small.
function options(word: VocabEntry, others: VocabEntry[], pick: (v: VocabEntry) => string): string[] {
  const wrong = others
    .map(pick)
    .filter((x) => x !== pick(word))
    .slice(0, 3);
  while (wrong.length < 3) wrong.push(`(mock option ${wrong.length + 1})`);
  return [pick(word), ...wrong];
}

export function mockQuestionsFor(word: VocabEntry, lesson: Pick<Lesson, "vocab">): Question[] {
  const others = lesson.vocab.filter((v) => v.id !== word.id);
  const blank = blankOut(word.exampleExtra, word.term);
  const make = (type: QuestionType, q: Partial<Question>): Question => ({
    id: newId("q"),
    vocabId: word.id,
    type,
    prompt: blank,
    answer: word.term,
    stale: false,
    createdAt: now(),
    ...q,
  });
  return [
    make("FILL_TYPING", {}),
    make("NATIVE_TO_EN_TYPING", { nativePrompt: word.meaning }),
    make("MCQ_FILL", { options: options(word, others, (v) => v.term) }),
    make("NATIVE_TO_EN_CHOICE", { nativePrompt: word.meaning, options: options(word, others, (v) => v.term) }),
    make("EN_TO_NATIVE", { prompt: word.term, answer: word.meaning, options: options(word, others, (v) => v.meaning) }),
    make("CONTEXT_MEANING", {
      prompt: word.exampleExtra.replace(new RegExp(escape(word.term), "i"), (m) => `**${m}**`),
      answer: word.meaning,
      options: options(word, others, (v) => v.meaning),
    }),
    make("MCQ_SITUATION", {
      prompt: "(mock situation) What would you say?",
      answer: word.exampleExtra,
      options: options(word, others, (v) => v.exampleExtra),
    }),
    make("MCQ_CORRECT_USAGE", {
      prompt: `Which sentence uses "${word.term}" correctly?`,
      answer: word.exampleExtra,
      options: options(word, others, (v) => v.exampleExtra),
    }),
  ];
}

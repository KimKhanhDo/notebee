// The end-of-quiz screen (screens.md, S4-AC11 and S4-AC12): the run's score, and the words
// answered wrong in it, once each.
import type { Question, VocabEntry } from "../../types";

export interface RunResult<V extends VocabEntry = VocabEntry> {
  correct: number;
  total: number;
  percent: number; // rounded to a whole number
  wrongWords: V[]; // in the order of the run's questions, once each
}

export function runResult<V extends VocabEntry>(
  questions: Question[],
  answers: Record<string, { correct: boolean }>,
  vocab: V[],
): RunResult<V> {
  const total = questions.length;
  const correct = questions.filter((q) => answers[q.id]?.correct).length;
  const byId = new Map(vocab.map((v) => [v.id, v]));
  const wrongIds = new Set(questions.filter((q) => answers[q.id] && !answers[q.id].correct).map((q) => q.vocabId));
  const wrongWords = [...wrongIds].map((id) => byId.get(id)).filter((v): v is V => v !== undefined);
  return { correct, total, percent: total === 0 ? 0 : Math.round((100 * correct) / total), wrongWords };
}

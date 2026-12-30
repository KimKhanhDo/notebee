import { describe, expect, it } from "vitest";
import type { Question, VocabEntry } from "../../../types";
import { runResult } from "./result";

const word = (id: string, term: string): VocabEntry => ({
  id,
  term,
  partOfSpeech: "PHRASAL_VERB",
  meaning: `nghĩa của ${term}`,
  exampleExtra: "",
  groupName: "Words",
  fromSource: true,
  order: 1,
  createdAt: "2026-12-01T00:00:00Z",
  updatedAt: "2026-12-01T00:00:00Z",
});
const question = (id: string, vocabId: string): Question => ({
  id,
  vocabId,
  type: "MCQ_FILL",
  prompt: "___",
  options: ["a", "b", "c", "d"],
  answer: "a",
  stale: false,
  createdAt: "2026-12-01T00:00:00Z",
});

const vocab = [word("v1", "get by"), word("v2", "run out of"), word("v3", "put off")];
const questions = [question("q1", "v2"), question("q2", "v1"), question("q3", "v2"), question("q4", "v3")];

describe("runResult", () => {
  it("gives the score as right answers out of the total and as a rounded percentage", () => {
    const r = runResult(
      questions,
      { q1: { correct: false }, q2: { correct: true }, q3: { correct: true }, q4: { correct: true } },
      vocab,
    );
    expect(r).toMatchObject({ correct: 3, total: 4, percent: 75 });
    expect(
      runResult(questions.slice(0, 3), { q1: { correct: true }, q2: { correct: true }, q3: { correct: false } }, vocab)
        .percent,
    ).toBe(67);
  });

  it("lists a word answered wrong twice once, in the order of the run", () => {
    const r = runResult(
      questions,
      { q1: { correct: false }, q2: { correct: true }, q3: { correct: false }, q4: { correct: false } },
      vocab,
    );
    expect(r.wrongWords.map((v) => v.term)).toEqual(["run out of", "put off"]);
  });

  it("lists no words for a run with no wrong answer", () => {
    const all = Object.fromEntries(questions.map((q) => [q.id, { correct: true }]));
    expect(runResult(questions, all, vocab)).toMatchObject({ percent: 100, wrongWords: [] });
  });

  it("leaves out a word that is no longer in the lesson", () => {
    expect(runResult([question("q9", "gone")], { q9: { correct: false } }, vocab).wrongWords).toEqual([]);
  });
});

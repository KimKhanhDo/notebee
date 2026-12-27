import { describe, expect, it } from "vitest";
import type { Question, QuestionType } from "../../types";
import { isCorrect } from "./check";

const question = (type: QuestionType, answer: string, acceptedAnswers?: string[]) =>
  ({ type, answer, acceptedAnswers }) as Question;

describe("isCorrect, typed answers", () => {
  it("ignores case and extra spaces", () => {
    expect(isCorrect(question("FILL_TYPING", "fill a void"), "  Fill  A void ")).toBe(true);
  });

  it("accepts any of the accepted answers, and nothing misspelt", () => {
    const q = question("NATIVE_TO_EN_TYPING", "fill a void", ["fill the void"]);
    expect(isCorrect(q, "Fill the void")).toBe(true);
    expect(isCorrect(q, "fil a void")).toBe(false);
    expect(isCorrect(q, "fill void")).toBe(false);
  });

  it("treats curly and straight apostrophes as the same", () => {
    expect(isCorrect(question("FILL_TYPING", "can't"), "can’t")).toBe(true);
    expect(isCorrect(question("FILL_TYPING", "can’t"), "can't")).toBe(true);
  });
});

describe("isCorrect, meaning to word", () => {
  // The English sentence is only in the hint, so the learner may give the word as listed.
  it("also accepts the word as listed when only the meaning is shown", () => {
    expect(isCorrect(question("NATIVE_TO_EN_TYPING", "running late"), "Run late", "run late")).toBe(true);
    expect(isCorrect(question("NATIVE_TO_EN_TYPING", "running late"), "running late", "run late")).toBe(true);
  });

  it("needs the form that fits the sentence when the sentence is shown", () => {
    expect(isCorrect(question("FILL_TYPING", "running late"), "run late", "run late")).toBe(false);
  });
});

describe("isCorrect, tapped options", () => {
  it("needs the exact option", () => {
    const q = question("MCQ_FILL", "retired", ["Retired"]);
    expect(isCorrect(q, "retired")).toBe(true);
    expect(isCorrect(q, "Retired")).toBe(false);
  });
});

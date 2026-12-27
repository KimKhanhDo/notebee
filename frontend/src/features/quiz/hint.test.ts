import { describe, expect, it } from "vitest";
import type { Question, QuestionType, VocabEntry } from "../../types";
import { hintLines, letterBlanks, wordCount } from "./hint";

const word = { term: "join in", partOfSpeech: "PHRASAL_VERB", meaning: "tham gia cùng" } as VocabEntry;
const question = (type: QuestionType, answer = "joined in") => ({ type, answer }) as Question;

describe("hintLines", () => {
  it("gives word type, word count and meaning when the word is hidden", () => {
    expect(hintLines(question("MCQ_FILL"), word)).toEqual(["Phrasal verb · 2 từ", "Nghĩa: tham gia cùng"]);
  });

  it("leaves out the meaning when it is already shown", () => {
    expect(hintLines(question("NATIVE_TO_EN_CHOICE"), word)).toEqual(["Phrasal verb · 2 từ"]);
  });

  it("leaves out the meaning and word count when the meaning is the answer", () => {
    expect(hintLines(question("EN_TO_NATIVE", "tham gia cùng"), word)).toEqual(["Phrasal verb"]);
    expect(hintLines(question("CONTEXT_MEANING", "tham gia cùng"), word)).toEqual(["Phrasal verb"]);
  });

  it("gives the meaning, but no word count, when the answer is a sentence", () => {
    expect(hintLines(question("MCQ_SITUATION", "Everyone joined in."), word)).toEqual([
      "Phrasal verb",
      "Nghĩa: tham gia cùng",
    ]);
    expect(hintLines(question("MCQ_CORRECT_USAGE", "Everyone joined in."), word)).toEqual([
      "Phrasal verb",
      "Nghĩa: tham gia cùng",
    ]);
  });

  // The answer box already shows the letter boxes, so no word count; the first letters help instead.
  it("gives word type, meaning and first letters for a typed question", () => {
    expect(hintLines(question("FILL_TYPING"), word)).toEqual([
      "Phrasal verb",
      "Nghĩa: tham gia cùng",
      "Bắt đầu bằng: j... i...",
    ]);
  });

  it("leaves out the meaning of a typed question when the meaning is shown", () => {
    expect(hintLines(question("NATIVE_TO_EN_TYPING", "can't-miss"), word)).toEqual([
      "Phrasal verb",
      "Bắt đầu bằng: c...",
    ]);
  });
});

describe("letterBlanks", () => {
  it("gives one _ per letter, with a wider gap between words", () => {
    expect(letterBlanks("fill a void")).toBe("_ _ _ _   _   _ _ _ _");
    expect(letterBlanks(" running  late ")).toBe("_ _ _ _ _ _ _   _ _ _ _");
  });

  it("shows hyphens and apostrophes as they are", () => {
    expect(letterBlanks("well-known")).toBe("_ _ _ _-_ _ _ _ _");
    expect(letterBlanks("can't")).toBe("_ _ _'_");
    expect(letterBlanks("Mum’s")).toBe("_ _ _’_");
  });

  it("shows other punctuation as it is too", () => {
    expect(letterBlanks("and so on, etc.")).toBe("_ _ _   _ _   _ _,   _ _ _.");
  });
});

describe("wordCount", () => {
  it("counts words separated by spaces", () => {
    expect(wordCount(" hear on the  grapevine ")).toBe(4);
    expect(wordCount("lively")).toBe(1);
  });
});

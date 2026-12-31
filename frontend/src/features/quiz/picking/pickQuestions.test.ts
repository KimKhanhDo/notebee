import { describe, expect, it } from "vitest";
import { CHOICE_TYPES, FILL_IN_TYPES } from "../../../constants/questionTypes";
import {
  answer,
  bank,
  countOf,
  isTypedType,
  minGap,
  pairsCloserThan,
  q,
  seeded,
  SEEDS,
  typesOf,
} from "../../../test/questionBank";
import type { QuestionType } from "../../../types";
import type { AnswerRecord } from "./history";
import { pickQuestions } from "./pickQuestions";

describe("pickQuestions", () => {
  it("multiple choice: 3 different choice types per word, no fill-in", () => {
    const { vocabIds, questions } = bank(5);
    const run = pickQuestions({ vocabIds, questions, attempts: [], kind: "MULTIPLE_CHOICE", random: seeded(1) });
    expect(run).toHaveLength(15);
    for (const v of vocabIds) {
      const types = typesOf(run, v);
      expect(new Set(types).size).toBe(3);
      expect(types.every((t) => CHOICE_TYPES.includes(t))).toBe(true);
    }
  });

  it("fill-in: both typing types for every word", () => {
    const { vocabIds, questions } = bank(4);
    const run = pickQuestions({ vocabIds, questions, attempts: [], kind: "FILL_IN", random: seeded(2) });
    for (const v of vocabIds) expect(typesOf(run, v).sort()).toEqual([...FILL_IN_TYPES].sort());
  });

  it("mixed: asks every word, in 30 questions when the words allow it (S4-AC15)", () => {
    // Words in the lesson, questions in the run.
    for (const [n, total] of [
      [4, 12],
      [10, 30],
      [25, 30],
      [50, 50],
    ]) {
      const { vocabIds, questions } = bank(n);
      const fewest = Math.floor(total / n);
      const expected = vocabIds.map((_, i) => (i < n - (total % n) ? fewest : fewest + 1));
      for (const seed of SEEDS) {
        const run = pickQuestions({ vocabIds, questions, attempts: [], kind: "MIXED", random: seeded(seed) });
        expect(run).toHaveLength(total);
        expect(vocabIds.map((v) => countOf(run, v)).sort((a, b) => a - b)).toEqual(expected);
      }
    }
  });

  it("gives the second question to missed words first, when only some words can have one", () => {
    const { vocabIds, questions } = bank(25);
    const missed = ["w3", "w11", "w24"];
    const attempts = missed.map((v) => answer(v, "MCQ_FILL", false));
    for (const seed of SEEDS) {
      const run = pickQuestions({ vocabIds, questions, attempts, kind: "MIXED", random: seeded(seed) });
      expect(run).toHaveLength(30);
      for (const v of missed) expect(countOf(run, v)).toBe(2);
    }
  });

  it("mixed: a new or missed word gets 2 choice questions and 1 typed, a word going well 2 typed and 1 choice", () => {
    const { vocabIds, questions } = bank(4);
    const attempts = [
      // w1 is new, w2 missed.
      answer("w2", "MCQ_FILL", true),
      answer("w2", "FILL_TYPING", false),
      // w3 and w4 are going well, though w3 is still on the mistake list.
      answer("w3", "FILL_TYPING", false),
      answer("w3", "MCQ_FILL", true),
      answer("w4", "MCQ_FILL", true),
    ].reverse(); // the order they are stored in does not say which is the latest
    for (const seed of SEEDS) {
      const run = pickQuestions({ vocabIds, questions, attempts, kind: "MIXED", random: seeded(seed) });
      for (const [vocabId, typed] of [
        ["w1", 1],
        ["w2", 1],
        ["w3", 2],
        ["w4", 2],
      ] as const) {
        const types = typesOf(run, vocabId);
        expect(new Set(types).size).toBe(3);
        expect(types.filter(isTypedType)).toHaveLength(typed);
      }
    }
  });

  it("mixed, asked once: a new or missed word gets a choice question, a word going well a typed one", () => {
    const { vocabIds, questions } = bank(30);
    const missed = vocabIds.slice(10, 15);
    const goingWell = vocabIds.slice(15);
    const attempts = [
      ...missed.map((v) => answer(v, "MCQ_FILL", false)),
      // Rule 1 within the typed group.
      answer("w16", "NATIVE_TO_EN_TYPING", false),
      ...goingWell.map((v) => answer(v, "MCQ_FILL", true)),
    ];
    for (const seed of SEEDS) {
      const run = pickQuestions({ vocabIds, questions, attempts, kind: "MIXED", random: seeded(seed) });
      expect(run).toHaveLength(30);
      for (const v of vocabIds) expect(typesOf(run, v).map(isTypedType)).toEqual([goingWell.includes(v)]);
      expect(typesOf(run, "w16")).toEqual(["NATIVE_TO_EN_TYPING"]);
    }
  });

  it("mixed: a new or missed word's typed question comes after its choice questions", () => {
    const { vocabIds, questions } = bank(10);
    const attempts = ["w1", "w2", "w3"].map((v) => answer(v, "MCQ_FILL", false));
    for (const seed of SEEDS) {
      const run = pickQuestions({ vocabIds, questions, attempts, kind: "MIXED", random: seeded(seed) });
      for (const v of vocabIds) expect(typesOf(run, v).map(isTypedType)).toEqual([false, false, true]);
    }
  });

  it("never picks a stale question, and leaves out a word with only stale questions", () => {
    const { vocabIds, questions } = bank(3);
    const marked = questions.map((x) =>
      x.vocabId === "w1" || (x.vocabId === "w2" && x.type === "MCQ_FILL") ? { ...x, stale: true } : x,
    );
    for (const seed of SEEDS) {
      const run = pickQuestions({
        vocabIds,
        questions: marked,
        attempts: [],
        kind: "MULTIPLE_CHOICE",
        random: seeded(seed),
      });
      expect(run.some((x) => x.stale)).toBe(false);
      expect(typesOf(run, "w1")).toEqual([]);
      expect(typesOf(run, "w2")).toHaveLength(3);
    }
  });

  it("takes what there is when a word has fewer types than asked, and replaces no skipped group", () => {
    const questions = [q("w1", "MCQ_FILL"), q("w1", "EN_TO_NATIVE"), q("w2", "MCQ_FILL"), q("w2", "EN_TO_NATIVE")];
    for (const kind of ["MULTIPLE_CHOICE", "MIXED"] as const) {
      const run = pickQuestions({ vocabIds: ["w1", "w2"], questions, attempts: [], kind, random: seeded(4) });
      expect(run.map((x) => x.id).sort()).toEqual(questions.map((x) => x.id).sort());
    }
    // In Mixed, w2 going well asks for typed, choice, typed: only the choice can be filled.
    const attempts = [answer("w2", "MCQ_FILL", true)];
    const run = pickQuestions({ vocabIds: ["w1", "w2"], questions, attempts, kind: "MIXED", random: seeded(4) });
    expect([countOf(run, "w1"), countOf(run, "w2")]).toEqual([2, 1]);
  });

  it("rule 1: a type whose most recent answer was wrong is always picked", () => {
    const { vocabIds, questions } = bank(3);
    const attempts = [
      answer("w1", "CONTEXT_MEANING", true),
      answer("w1", "CONTEXT_MEANING", false),
      answer("w2", "MCQ_SITUATION", false),
      answer("w2", "MCQ_SITUATION", true),
    ];
    let w2SituationCount = 0;
    for (const seed of SEEDS) {
      const run = pickQuestions({ vocabIds, questions, attempts, kind: "MULTIPLE_CHOICE", random: seeded(seed) });
      expect(typesOf(run, "w1")).toContain("CONTEXT_MEANING");
      if (typesOf(run, "w2").includes("MCQ_SITUATION")) w2SituationCount++;
    }
    expect(w2SituationCount).toBe(0); // answered right, and 5 never-answered types come first
  });

  it("rule 1 also applies to fill-in types in mixed", () => {
    const { vocabIds, questions } = bank(2);
    const attempts = [answer("w1", "FILL_TYPING", true), answer("w1", "NATIVE_TO_EN_TYPING", false)];
    for (const seed of SEEDS) {
      const run = pickQuestions({ vocabIds, questions, attempts, kind: "MIXED", random: seeded(seed) });
      expect(typesOf(run, "w1").filter(isTypedType)).toEqual(["NATIVE_TO_EN_TYPING"]);
    }
  });

  it("rule 2: types never answered come before types last answered right", () => {
    const { vocabIds, questions } = bank(1);
    const attempts = (["MCQ_FILL", "EN_TO_NATIVE", "NATIVE_TO_EN_CHOICE"] as QuestionType[]).map((t) =>
      answer("w1", t, true),
    );
    for (const seed of SEEDS) {
      const run = pickQuestions({ vocabIds, questions, attempts, kind: "MULTIPLE_CHOICE", random: seeded(seed) });
      expect(typesOf(run, "w1").sort()).toEqual(["CONTEXT_MEANING", "MCQ_CORRECT_USAGE", "MCQ_SITUATION"]);
    }
  });

  it("history follows the word and type: an answer to a question since made again still counts", () => {
    const { vocabIds, questions } = bank(2);
    // w1 was edited and its questions made again: the bank holds only new ids.
    const remade = questions.map((x) => (x.vocabId === "w1" ? { ...x, id: `${x.id}:new` } : x));
    const attempts = [answer("w1", "MCQ_FILL", false)];
    for (const seed of SEEDS) {
      const run = pickQuestions({
        vocabIds,
        questions: remade,
        attempts,
        kind: "MULTIPLE_CHOICE",
        random: seeded(seed),
      });
      expect(typesOf(run, "w1")).toContain("MCQ_FILL");
    }
  });

  it("reads the latest answer by time, whatever offset it was stored with", () => {
    const { vocabIds, questions } = bank(1);
    const attempts: AnswerRecord[] = [
      { vocabId: "w1", questionType: "MCQ_FILL", correct: false, answeredAt: "2026-11-21T20:11:00+11:00" }, // 09:11Z
      { vocabId: "w1", questionType: "MCQ_FILL", correct: true, answeredAt: "2026-11-21T15:00:00.000Z" }, // later
    ];
    const kept = SEEDS.filter((seed) =>
      typesOf(
        pickQuestions({ vocabIds, questions, attempts, kind: "MULTIPLE_CHOICE", random: seeded(seed) }),
        "w1",
      ).includes("MCQ_FILL"),
    );
    expect(kept).toEqual([]); // last answered right, and 5 never-answered types come first
  });

  it("ignores answers on words not in the list (e.g. deleted words)", () => {
    const { vocabIds, questions } = bank(1);
    const attempts = [answer("gone", "MCQ_FILL", false)];
    const run = pickQuestions({ vocabIds, questions, attempts, kind: "MULTIPLE_CHOICE", random: seeded(6) });
    expect(new Set(run.map((x) => x.vocabId))).toEqual(new Set(["w1"]));
  });

  it("rule 3: no type takes over the run", () => {
    // 6 words x 3 = 18 choice questions over 6 types: each type exactly 3 times.
    const { vocabIds, questions } = bank(6);
    for (const seed of SEEDS) {
      const run = pickQuestions({ vocabIds, questions, attempts: [], kind: "MULTIPLE_CHOICE", random: seeded(seed) });
      const counts = CHOICE_TYPES.map((t) => run.filter((x) => x.type === t).length);
      expect(counts).toEqual([3, 3, 3, 3, 3, 3]);
    }
  });

  it("rule 3 counts only the questions that are in the run", () => {
    // 30 new words: 1 choice question each, over 6 types.
    const { vocabIds, questions } = bank(30);
    for (const seed of SEEDS) {
      const run = pickQuestions({ vocabIds, questions, attempts: [], kind: "MIXED", random: seeded(seed) });
      expect(CHOICE_TYPES.map((t) => run.filter((x) => x.type === t).length)).toEqual([5, 5, 5, 5, 5, 5]);
    }
  });

  it("rule 3 in mixed: the typing types take turns", () => {
    const { vocabIds, questions } = bank(4);
    for (const seed of SEEDS) {
      const run = pickQuestions({ vocabIds, questions, attempts: [], kind: "MIXED", random: seeded(seed) });
      expect(FILL_IN_TYPES.map((t) => run.filter((x) => x.type === t).length)).toEqual([2, 2]);
    }
  });

  it("rule 4: different runs pick different types", () => {
    const { vocabIds, questions } = bank(1);
    const picks = new Set(
      SEEDS.map((seed) =>
        typesOf(
          pickQuestions({ vocabIds, questions, attempts: [], kind: "MULTIPLE_CHOICE", random: seeded(seed) }),
          "w1",
        )
          .sort()
          .join(),
      ),
    );
    expect(picks.size).toBeGreaterThan(3);
  });

  it("goes through the words in random order", () => {
    const { vocabIds, questions } = bank(5);
    const firsts = new Set(
      SEEDS.map(
        (seed) =>
          pickQuestions({ vocabIds, questions, attempts: [], kind: "MULTIPLE_CHOICE", random: seeded(seed) })[0]
            .vocabId,
      ),
    );
    expect(firsts.size).toBeGreaterThan(1);
  });

  it("never puts two questions about the same word next to each other, with only 2 words", () => {
    const { vocabIds, questions } = bank(2);
    for (const kind of ["MULTIPLE_CHOICE", "FILL_IN", "MIXED"] as const)
      for (const seed of SEEDS) {
        const run = pickQuestions({ vocabIds, questions, attempts: [], kind, random: seeded(seed) });
        expect(pairsCloserThan(run, 2)).toBe(0);
      }
  });

  it("keeps questions about the same word at least 3 apart when there are 3 words or more", () => {
    for (const n of [3, 4, 5, 10]) {
      const { vocabIds, questions } = bank(n);
      for (const kind of ["MULTIPLE_CHOICE", "FILL_IN", "MIXED"] as const)
        for (const seed of SEEDS) {
          const run = pickQuestions({ vocabIds, questions, attempts: [], kind, random: seeded(seed) });
          expect(minGap(run)).toBeGreaterThanOrEqual(3);
        }
    }
  });

  it("keeps the 3 apart rule with uneven words when the words allow it, and not next to each other otherwise", () => {
    // w1 has 3 questions, each other word 1. With 5 words (7 questions) w1 fits only in places 1, 4 and 7.
    const uneven = (others: string[]) => [...bank(1).questions, ...others.map((v) => q(v, "MCQ_FILL"))];
    for (const seed of SEEDS) {
      const run = pickQuestions({
        vocabIds: ["w1", "w2", "w3", "w4", "w5"],
        questions: uneven(["w2", "w3", "w4", "w5"]),
        attempts: [],
        kind: "MULTIPLE_CHOICE",
        random: seeded(seed),
      });
      expect(run).toHaveLength(7);
      expect([run[0], run[3], run[6]].every((x) => x.vocabId === "w1")).toBe(true);
    }
    // With 3 words (5 questions) 3 apart cannot be kept: w1 still never sits next to itself.
    for (const seed of SEEDS) {
      const run = pickQuestions({
        vocabIds: ["w1", "w2", "w3"],
        questions: uneven(["w2", "w3"]),
        attempts: [],
        kind: "MULTIPLE_CHOICE",
        random: seeded(seed),
      });
      expect(run).toHaveLength(5);
      expect(minGap(run)).toBe(2);
    }
  });

  it("keeps all pairs but 1 at least 3 apart for words with 3, 2 and 1 questions", () => {
    const questions = [...bank(1).questions, q("w2", "MCQ_FILL"), q("w2", "EN_TO_NATIVE"), q("w3", "MCQ_FILL")];
    for (const seed of SEEDS) {
      const run = pickQuestions({
        vocabIds: ["w1", "w2", "w3"],
        questions,
        attempts: [],
        kind: "MULTIPLE_CHOICE",
        random: seeded(seed),
      });
      expect(run).toHaveLength(6);
      expect(pairsCloserThan(run, 3)).toBe(1);
      expect(pairsCloserThan(run, 2)).toBe(0);
    }
  });

  it("loses no question when one word has too many to keep apart", () => {
    const questions = [...bank(1).questions, q("w2", "MCQ_FILL")];
    for (const seed of SEEDS) {
      const run = pickQuestions({
        vocabIds: ["w1", "w2"],
        questions,
        attempts: [],
        kind: "FILL_IN",
        random: seeded(seed),
      });
      // w1 has 2 fill-in questions, w2 has none: w1 w1 cannot be avoided, but nothing is lost.
      expect(run.map((x) => x.vocabId)).toEqual(["w1", "w1"]);
    }
    const mixed = [...bank(1).questions, q("w2", "FILL_TYPING")];
    for (const seed of SEEDS) {
      const run = pickQuestions({
        vocabIds: ["w1", "w2"],
        questions: mixed,
        attempts: [],
        kind: "MIXED",
        random: seeded(seed),
      });
      // 3 for w1, 1 for w2: only 1 pair has to be next to each other.
      expect(run).toHaveLength(4);
      expect(pairsCloserThan(run, 2)).toBe(1);
    }
  });

  it("is pure: same seed gives the same run, and the inputs are not changed", () => {
    const { vocabIds, questions } = bank(4);
    const attempts = [answer("w1", "MCQ_FILL", false)];
    const before = JSON.stringify({ vocabIds, questions, attempts });
    const a = pickQuestions({ vocabIds, questions, attempts, kind: "MIXED", random: seeded(9) });
    const b = pickQuestions({ vocabIds, questions, attempts, kind: "MIXED", random: seeded(9) });
    expect(a.map((x) => x.id)).toEqual(b.map((x) => x.id));
    expect(JSON.stringify({ vocabIds, questions, attempts })).toBe(before);
  });

  it("ignores questions of words not in the list (e.g. deleted words)", () => {
    const { questions } = bank(3);
    const run = pickQuestions({
      vocabIds: ["w1"],
      questions,
      attempts: [],
      kind: "MULTIPLE_CHOICE",
      random: seeded(5),
    });
    expect(new Set(run.map((x) => x.vocabId))).toEqual(new Set(["w1"]));
  });
});

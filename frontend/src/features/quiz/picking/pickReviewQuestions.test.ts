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
  typedCount,
  typesOf,
} from "../../../test/questionBank";
import type { Question } from "../../../types";
import { MISTAKES_REVIEW_SIZE, pickReviewQuestions, REVIEW_SIZE } from "./pickReviewQuestions";

describe("pickReviewQuestions", () => {
  // n words, each answered right once, w1 longest ago.
  function studied(n: number) {
    const { vocabIds, questions } = bank(n);
    const attempts = vocabIds.map((v) => answer(v, "MCQ_FILL", true));
    return { vocabIds, questions, attempts };
  }
  const wordsOf = (qs: Question[]) => new Set(qs.map((x) => x.vocabId));

  it("has 30 questions", () => {
    expect(REVIEW_SIZE).toBe(30);
  });

  it("ordering: mistake list first, then the oldest latest answer", () => {
    const { vocabIds, questions, attempts } = studied(40);
    // w38, w39, w40 were answered last but are on the mistake list.
    const mistakeIds = ["w38", "w39", "w40"];
    for (const seed of SEEDS) {
      const run = pickReviewQuestions({
        vocabIds,
        mistakeIds,
        questions,
        attempts,
        kind: "MULTIPLE_CHOICE",
        random: seeded(seed),
      });
      const expected = [...vocabIds.slice(0, 27), ...mistakeIds];
      expect([...wordsOf(run)].sort()).toEqual(expected.sort());
    }
  });

  it("ordering: a word never answered counts as the oldest", () => {
    const { vocabIds, questions, attempts } = studied(31);
    const fresh = bank(32).questions.filter((x) => x.vocabId === "w32");
    for (const seed of SEEDS) {
      const run = pickReviewQuestions({
        vocabIds: [...vocabIds, "w32"],
        mistakeIds: [],
        questions: [...questions, ...fresh],
        attempts,
        kind: "MULTIPLE_CHOICE",
        random: seeded(seed),
      });
      expect(wordsOf(run).has("w32")).toBe(true);
      expect(wordsOf(run).has("w31")).toBe(false);
      expect(wordsOf(run).has("w30")).toBe(false);
    }
  });

  it("ordering: words with no answers are taken in random order", () => {
    const { vocabIds, questions } = bank(40);
    const picks = new Set(
      SEEDS.map((seed) =>
        [
          ...wordsOf(
            pickReviewQuestions({
              vocabIds,
              mistakeIds: [],
              questions,
              attempts: [],
              kind: "MULTIPLE_CHOICE",
              random: seeded(seed),
            }),
          ),
        ]
          .sort()
          .join(),
      ),
    );
    expect(picks.size).toBeGreaterThan(1);
  });

  it("ordering: with fewer than 30 words, extra types go to the first words in the order", () => {
    // 7 words x 4 rounds = 28; the 5th round stops after 2 words, which must be the mistakes.
    const { vocabIds, questions, attempts } = studied(7);
    const mistakeIds = ["w6", "w7"];
    for (const seed of SEEDS) {
      const run = pickReviewQuestions({
        vocabIds,
        mistakeIds,
        questions,
        attempts,
        kind: "MULTIPLE_CHOICE",
        random: seeded(seed),
      });
      expect(run).toHaveLength(30);
      for (const v of vocabIds) expect(countOf(run, v)).toBe(mistakeIds.includes(v) ? 5 : 4);
    }
  });

  it("30 words or more: the first 30 words, 1 question each", () => {
    const { vocabIds, questions, attempts } = studied(45);
    for (const kind of ["MULTIPLE_CHOICE", "FILL_IN", "MIXED"] as const) {
      const run = pickReviewQuestions({ vocabIds, mistakeIds: [], questions, attempts, kind, random: seeded(1) });
      expect(run).toHaveLength(30);
      expect(wordsOf(run).size).toBe(30);
    }
  });

  it("30 words or more: the type follows rule 1 within the word", () => {
    const { vocabIds, questions, attempts } = studied(30);
    const withWrong = [...attempts, answer("w1", "CONTEXT_MEANING", false)];
    for (const seed of SEEDS) {
      const run = pickReviewQuestions({
        vocabIds,
        mistakeIds: ["w1"],
        questions,
        attempts: withWrong,
        kind: "MULTIPLE_CHOICE",
        random: seeded(seed),
      });
      expect(typesOf(run, "w1")).toEqual(["CONTEXT_MEANING"]);
    }
  });

  it("ordering: compares answer times, whatever offset they were stored with", () => {
    const { vocabIds, questions, attempts } = studied(31);
    // w30 was answered before w31, though its stored text sorts after it.
    const times = [
      ...attempts.slice(0, 29),
      { ...attempts[29], answeredAt: "2026-11-21T20:11:00+11:00" },
      { ...attempts[30], answeredAt: "2026-11-21T15:00:00.000Z" },
    ];
    for (const seed of SEEDS) {
      const run = pickReviewQuestions({
        vocabIds,
        mistakeIds: [],
        questions,
        attempts: times,
        kind: "MULTIPLE_CHOICE",
        random: seeded(seed),
      });
      expect(wordsOf(run).has("w30")).toBe(true);
      expect(wordsOf(run).has("w31")).toBe(false);
    }
  });

  it("mixed: no typed question for a new or missed word, and 2 in 3 of those going well (S6-AC3)", () => {
    const { vocabIds, questions } = bank(30);
    // w1 to w3 are missed, w4 to w10 new, and 20 words are going well.
    const goingWell = vocabIds.slice(10);
    const attempts = [
      ...["w1", "w2", "w3"].map((v) => answer(v, "FILL_TYPING", false)),
      ...goingWell.map((v) => answer(v, "MCQ_FILL", true)),
    ];
    for (const seed of SEEDS) {
      const run = pickReviewQuestions({
        vocabIds,
        mistakeIds: ["w1", "w2", "w3"],
        questions,
        attempts,
        kind: "MIXED",
        random: seeded(seed),
      });
      expect(run).toHaveLength(30);
      expect(run.filter((x) => isTypedType(x.type) && !goingWell.includes(x.vocabId))).toEqual([]);
      expect([13, 14]).toContain(typedCount(run)); // two thirds of 20
    }
  });

  it("mixed: of 30 words going well exactly 20 get a typed question, not always the same ones", () => {
    const { vocabIds, questions, attempts } = studied(30);
    const firstWordTyped = new Set<boolean>();
    for (const seed of SEEDS) {
      const run = pickReviewQuestions({
        vocabIds,
        mistakeIds: [],
        questions,
        attempts,
        kind: "MIXED",
        random: seeded(seed),
      });
      expect(typedCount(run)).toBe(20);
      firstWordTyped.add(isTypedType(typesOf(run, "w1")[0]));
    }
    expect(firstWordTyped).toEqual(new Set([true, false]));
  });

  it("mixed: words going well with no typed question are left out of the two thirds", () => {
    const { vocabIds, questions, attempts } = studied(30);
    const choiceOnly = vocabIds.slice(0, 12);
    const bankWithout = questions.filter((x) => !(choiceOnly.includes(x.vocabId) && isTypedType(x.type)));
    for (const seed of SEEDS) {
      const run = pickReviewQuestions({
        vocabIds,
        mistakeIds: [],
        questions: bankWithout,
        attempts,
        kind: "MIXED",
        random: seeded(seed),
      });
      expect(run).toHaveLength(30);
      expect(typedCount(run)).toBe(12); // two thirds of the other 18
    }
  });

  it("mixed, fewer than 30 words: a word's groups come in the same order as in a lesson quiz", () => {
    const { vocabIds, questions } = bank(10);
    const goingWell = vocabIds.slice(0, 5);
    const attempts = goingWell.map((v) => answer(v, "MCQ_FILL", true));
    // 2 questions for each word, then 3.
    for (const size of [20, 30])
      for (const seed of SEEDS) {
        const run = pickReviewQuestions({
          vocabIds,
          mistakeIds: [],
          questions,
          attempts,
          kind: "MIXED",
          size,
          random: seeded(seed),
        });
        for (const v of vocabIds) {
          // screens.md, "In a lesson quiz (S4)".
          const typed = goingWell.includes(v) ? size / 10 - 1 : size / 10 - 2;
          expect(typesOf(run, v).filter(isTypedType)).toHaveLength(typed);
        }
      }
  });

  it("mixed: a new or missed word's typed questions come after all its choice questions", () => {
    // 2 words give all their 16 questions, 10 words give 3 each. w1 is missed, the rest new.
    for (const [n, choice, typed] of [
      [2, 6, 2],
      [10, 2, 1],
    ]) {
      const { vocabIds, questions } = bank(n);
      const expected = [...Array<boolean>(choice).fill(false), ...Array<boolean>(typed).fill(true)];
      const attempts = [answer("w1", "MCQ_FILL", false)];
      for (const seed of SEEDS) {
        const run = pickReviewQuestions({
          vocabIds,
          mistakeIds: ["w1"],
          questions,
          attempts,
          kind: "MIXED",
          random: seeded(seed),
        });
        for (const v of vocabIds) expect(typesOf(run, v).map(isTypedType)).toEqual(expected);
      }
    }
  });

  it("mixed: a word with no type left in its group gets one from the other group", () => {
    const { vocabIds, questions, attempts } = studied(30);
    const choiceOnly = questions.filter((x) => !isTypedType(x.type));
    const going = pickReviewQuestions({
      vocabIds,
      mistakeIds: [],
      questions: choiceOnly,
      attempts,
      kind: "MIXED",
      random: seeded(1),
    });
    expect(going).toHaveLength(30);
    const typedOnly = vocabIds.map((v) => q(v, "FILL_TYPING"));
    const fresh = pickReviewQuestions({
      vocabIds,
      mistakeIds: [],
      questions: typedOnly,
      attempts: [],
      kind: "MIXED",
      random: seeded(1),
    });
    expect(fresh).toHaveLength(30);
  });

  it("30 words or more: rule 3 spreads the types over the run", () => {
    const { vocabIds, questions } = bank(30);
    for (const seed of SEEDS) {
      const mc = pickReviewQuestions({
        vocabIds,
        mistakeIds: [],
        questions,
        attempts: [],
        kind: "MULTIPLE_CHOICE",
        random: seeded(seed),
      });
      expect(CHOICE_TYPES.map((t) => mc.filter((x) => x.type === t).length)).toEqual([5, 5, 5, 5, 5, 5]);
      const fill = pickReviewQuestions({
        vocabIds,
        mistakeIds: [],
        questions,
        attempts: [],
        kind: "FILL_IN",
        random: seeded(seed),
      });
      expect(FILL_IN_TYPES.map((t) => fill.filter((x) => x.type === t).length)).toEqual([15, 15]);
    }
  });

  it("fewer than 30 words: types are added word by word until 30", () => {
    const { vocabIds, questions } = bank(10);
    for (const seed of SEEDS) {
      const run = pickReviewQuestions({
        vocabIds,
        mistakeIds: [],
        questions,
        attempts: [],
        kind: "MULTIPLE_CHOICE",
        random: seeded(seed),
      });
      expect(run).toHaveLength(30);
      for (const v of vocabIds) {
        expect(countOf(run, v)).toBe(3);
        expect(new Set(typesOf(run, v)).size).toBe(3);
      }
    }
    // 7 words: some are asked a 4th and a 5th time.
    const mixed = pickReviewQuestions({ ...bank(7), mistakeIds: [], attempts: [], kind: "MIXED", random: seeded(1) });
    expect(new Set(mixed.map((x) => x.id)).size).toBe(30);
  });

  it("too few questions to reach 30: every fresh question of the kind", () => {
    const { vocabIds, questions } = bank(7);
    const fill = pickReviewQuestions({
      vocabIds,
      mistakeIds: [],
      questions,
      attempts: [],
      kind: "FILL_IN",
      random: seeded(1),
    });
    expect(fill).toHaveLength(14);
    const mc = pickReviewQuestions({
      vocabIds: ["w1", "w2", "w3", "w4"],
      mistakeIds: [],
      questions,
      attempts: [],
      kind: "MULTIPLE_CHOICE",
      random: seeded(1),
    });
    expect(mc).toHaveLength(24);
    expect(new Set(mc.map((x) => x.id)).size).toBe(24);
  });

  it("never picks a stale question, and a word with nothing fresh leaves room for the next", () => {
    const { vocabIds, questions, attempts } = studied(31);
    const marked = questions.map((x) => (x.vocabId === "w1" ? { ...x, stale: true } : x));
    for (const seed of SEEDS) {
      const run = pickReviewQuestions({
        vocabIds,
        mistakeIds: ["w1"],
        questions: marked,
        attempts,
        kind: "MIXED",
        random: seeded(seed),
      });
      expect(run.some((x) => x.stale)).toBe(false);
      expect(run).toHaveLength(30);
      expect(wordsOf(run).has("w1")).toBe(false);
      expect(wordsOf(run).has("w31")).toBe(true);
    }
  });

  it("ignores questions and answers of words not chosen", () => {
    const { questions } = bank(5);
    const run = pickReviewQuestions({
      vocabIds: ["w1"],
      mistakeIds: ["w2"],
      questions,
      attempts: [answer("w2", "MCQ_FILL", false)],
      kind: "MULTIPLE_CHOICE",
      random: seeded(1),
    });
    expect(wordsOf(run)).toEqual(new Set(["w1"]));
    expect(run).toHaveLength(6);
  });

  it("keeps questions about the same word at least 3 apart when there are 3 words or more", () => {
    for (const n of [3, 5, 7, 12, 29, 45]) {
      const { vocabIds, questions } = bank(n);
      for (const kind of ["MULTIPLE_CHOICE", "FILL_IN", "MIXED"] as const)
        for (const seed of SEEDS) {
          const run = pickReviewQuestions({
            vocabIds,
            mistakeIds: [],
            questions,
            attempts: [],
            kind,
            random: seeded(seed),
          });
          expect(minGap(run)).toBeGreaterThanOrEqual(3);
        }
    }
  });

  it("a My mistakes run has at most 10 questions", () => {
    expect(MISTAKES_REVIEW_SIZE).toBe(10);
    const { vocabIds, questions, attempts } = studied(4);
    const run = pickReviewQuestions({
      vocabIds,
      mistakeIds: vocabIds,
      questions,
      attempts,
      kind: "MIXED",
      size: MISTAKES_REVIEW_SIZE,
      random: seeded(3),
    });
    expect(run).toHaveLength(10);
    for (const v of vocabIds) expect(countOf(run, v)).toBeGreaterThanOrEqual(2);
    expect(minGap(run)).toBeGreaterThanOrEqual(3);
    const many = studied(12);
    const big = pickReviewQuestions({
      ...many,
      mistakeIds: many.vocabIds,
      kind: "MIXED",
      size: MISTAKES_REVIEW_SIZE,
      random: seeded(3),
    });
    expect(big).toHaveLength(10);
    expect(wordsOf(big)).toEqual(new Set(many.vocabIds.slice(0, 10)));
  });

  it("never puts two questions about the same word next to each other, with only 2 words", () => {
    const { vocabIds, questions } = bank(2);
    for (const kind of ["MULTIPLE_CHOICE", "FILL_IN", "MIXED"] as const)
      for (const seed of SEEDS) {
        const run = pickReviewQuestions({
          vocabIds,
          mistakeIds: [],
          questions,
          attempts: [],
          kind,
          random: seeded(seed),
        });
        expect(pairsCloserThan(run, 2)).toBe(0);
      }
  });

  it("is pure: same seed gives the same run, and the inputs are not changed", () => {
    const { vocabIds, questions, attempts } = studied(12);
    const mistakeIds = ["w3"];
    const before = JSON.stringify({ vocabIds, mistakeIds, questions, attempts });
    const a = pickReviewQuestions({ vocabIds, mistakeIds, questions, attempts, kind: "MIXED", random: seeded(9) });
    const b = pickReviewQuestions({ vocabIds, mistakeIds, questions, attempts, kind: "MIXED", random: seeded(9) });
    expect(a.map((x) => x.id)).toEqual(b.map((x) => x.id));
    expect(JSON.stringify({ vocabIds, mistakeIds, questions, attempts })).toBe(before);
  });
});

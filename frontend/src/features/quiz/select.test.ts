// Question selection (screens.md, "How questions are picked"). Written before the code.
import { describe, expect, it } from "vitest";
import type { Question, QuestionType } from "../../types";
import { CHOICE_TYPES, FILL_IN_TYPES } from "./modes";
import { MISTAKES_REVIEW_SIZE, pickQuestions, pickReviewQuestions, REVIEW_SIZE, type AnswerRecord } from "./select";

const ALL_TYPES = [...FILL_IN_TYPES, ...CHOICE_TYPES];

// Small seeded generator so a run can be repeated.
function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

const q = (vocabId: string, type: QuestionType, stale = false): Question => ({
  id: `${vocabId}:${type}`,
  vocabId,
  type,
  prompt: "p ___",
  answer: "a",
  stale,
  createdAt: "2026-11-20T00:00:00Z",
});

// n words, each with one question of every type.
function bank(n: number) {
  const vocabIds = Array.from({ length: n }, (_, i) => `w${i + 1}`);
  return { vocabIds, questions: vocabIds.flatMap((v) => ALL_TYPES.map((t) => q(v, t))) };
}

let clock = 0;
const answer = (vocabId: string, type: QuestionType, correct: boolean): AnswerRecord => ({
  vocabId,
  questionType: type,
  correct,
  answeredAt: new Date(Date.UTC(2026, 10, 20, 0, 0, clock++)).toISOString(),
});

// The smallest distance between two questions about the same word (Infinity when no word repeats).
function minGap(qs: Question[]): number {
  const last = new Map<string, number>();
  let gap = Infinity;
  qs.forEach((x, i) => {
    const before = last.get(x.vocabId);
    if (before !== undefined) gap = Math.min(gap, i - before);
    last.set(x.vocabId, i);
  });
  return gap;
}

const typesOf = (qs: Question[], vocabId: string) => qs.filter((x) => x.vocabId === vocabId).map((x) => x.type);
const SEEDS = Array.from({ length: 40 }, (_, i) => i + 1);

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

  it("mixed: 1 typing type and 2 choice types per word", () => {
    const { vocabIds, questions } = bank(4);
    const run = pickQuestions({ vocabIds, questions, attempts: [], kind: "MIXED", random: seeded(3) });
    for (const v of vocabIds) {
      const types = typesOf(run, v);
      expect(types.filter((t) => FILL_IN_TYPES.includes(t))).toHaveLength(1);
      expect(types.filter((t) => CHOICE_TYPES.includes(t))).toHaveLength(2);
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

  it("takes what there is when a word has fewer types than the kind asks for", () => {
    const questions = [q("w1", "MCQ_FILL"), q("w1", "EN_TO_NATIVE"), q("w2", "MCQ_FILL"), q("w2", "EN_TO_NATIVE")];
    const run = pickQuestions({
      vocabIds: ["w1", "w2"],
      questions,
      attempts: [],
      kind: "MULTIPLE_CHOICE",
      random: seeded(4),
    });
    expect(run).toHaveLength(4);
  });

  it("rule 1: a type whose most recent answer was wrong is always picked", () => {
    const { vocabIds, questions } = bank(3);
    const attempts = [
      answer("w1", "CONTEXT_MEANING", true),
      answer("w1", "CONTEXT_MEANING", false), // latest is wrong
      answer("w2", "MCQ_SITUATION", false),
      answer("w2", "MCQ_SITUATION", true), // latest is right: no priority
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
    const attempts = [answer("w1", "NATIVE_TO_EN_TYPING", false), answer("w1", "FILL_TYPING", true)];
    for (const seed of SEEDS) {
      const run = pickQuestions({ vocabIds, questions, attempts, kind: "MIXED", random: seeded(seed) });
      expect(typesOf(run, "w1").filter((t) => FILL_IN_TYPES.includes(t))).toEqual(["NATIVE_TO_EN_TYPING"]);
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
    const attempts = [answer("w1", "MCQ_FILL", false)]; // answered on the old question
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

  it("never puts two questions about the same word next to each other", () => {
    for (const n of [2, 3, 5, 10]) {
      const { vocabIds, questions } = bank(n);
      for (const kind of ["MULTIPLE_CHOICE", "FILL_IN", "MIXED"] as const)
        for (const seed of SEEDS) {
          const run = pickQuestions({ vocabIds, questions, attempts: [], kind, random: seeded(seed) });
          for (let i = 1; i < run.length; i++) expect(run[i].vocabId).not.toBe(run[i - 1].vocabId);
        }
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

  it("keeps the gap rule even when one word has more questions than the others", () => {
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
      // 3 for w1, 1 for w2: w1 w2 w1 w1 is the best possible, w1 must lead.
      expect(run).toHaveLength(4);
      expect(run[0].vocabId).toBe("w1");
      expect(run[1].vocabId).toBe("w2");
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

describe("pickReviewQuestions", () => {
  // n words, each answered once, w1 longest ago.
  function studied(n: number) {
    const { vocabIds, questions } = bank(n);
    const attempts = vocabIds.map((v) => answer(v, "MCQ_FILL", true));
    return { vocabIds, questions, attempts };
  }
  const wordsOf = (qs: Question[]) => new Set(qs.map((x) => x.vocabId));
  const countOf = (qs: Question[], vocabId: string) => qs.filter((x) => x.vocabId === vocabId).length;
  const typed = (qs: Question[]) => qs.filter((x) => FILL_IN_TYPES.includes(x.type)).length;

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

  it("mixed: a type the learner last got wrong is asked even when the share wants the other group", () => {
    const { vocabIds, questions, attempts } = studied(30);
    const withWrong = [...attempts, ...vocabIds.slice(0, 3).map((v) => answer(v, "FILL_TYPING", false))];
    for (const seed of SEEDS) {
      const run = pickReviewQuestions({
        vocabIds,
        mistakeIds: ["w1", "w2", "w3"],
        questions,
        attempts: withWrong,
        kind: "MIXED",
        random: seeded(seed),
      });
      for (const v of ["w1", "w2", "w3"]) expect(typesOf(run, v)).toEqual(["FILL_TYPING"]);
      expect(Math.abs(typed(run) - 10)).toBeLessThanOrEqual(1);
    }
  });

  it("mixed: which words get a typed question changes from run to run", () => {
    const { vocabIds, questions } = bank(30);
    const firstWordTyped = new Set(
      SEEDS.map((seed) => {
        const run = pickReviewQuestions({
          vocabIds,
          mistakeIds: ["w1"],
          questions,
          attempts: [],
          kind: "MIXED",
          random: seeded(seed),
        });
        return FILL_IN_TYPES.includes(typesOf(run, "w1")[0]);
      }),
    );
    expect(firstWordTyped).toEqual(new Set([true, false]));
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

  it("mixed: about 1 fill-in question for every 2 choice questions", () => {
    for (const n of [45, 30, 12, 7]) {
      const { vocabIds, questions } = bank(n);
      for (const seed of SEEDS) {
        const run = pickReviewQuestions({
          vocabIds,
          mistakeIds: [],
          questions,
          attempts: [],
          kind: "MIXED",
          random: seeded(seed),
        });
        expect(run).toHaveLength(30);
        // Exact with 1 question per word; with fewer words, a word out of typed types can cost one.
        if (n >= 30) expect(typed(run)).toBe(10);
        else expect(Math.abs(typed(run) - 10)).toBeLessThanOrEqual(1);
      }
    }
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
    // Every word is asked, 2 or 3 times each, and none sits next to itself.
    for (const v of vocabIds) expect(countOf(run, v)).toBeGreaterThanOrEqual(2);
    expect(minGap(run)).toBeGreaterThanOrEqual(3);
    // With 12 mistake words, the first 10 in the order get 1 question each.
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

  it("never puts two questions about the same word next to each other", () => {
    for (const n of [2, 5, 7, 12, 29, 45]) {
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
          for (let i = 1; i < run.length; i++) expect(run[i].vocabId).not.toBe(run[i - 1].vocabId);
        }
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

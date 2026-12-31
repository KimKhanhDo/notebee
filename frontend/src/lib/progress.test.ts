import { describe, expect, it } from "vitest";
import type { QuestionType } from "../types";
import { answersPerDay, dayOf, finishingAnswer, learnedWords, mistakeList, streak, type WordAnswer } from "./progress";

let clock = 0;
const answers = (vocabId: string, marks: string): WordAnswer[] =>
  Array.from(marks, (m) => ({
    vocabId,
    correct: m === "+",
    answeredAt: new Date(Date.UTC(2026, 10, 20, 0, 0, clock++)).toISOString(),
  }));

describe("mistakeList", () => {
  it("a word joins on a wrong answer", () => {
    expect(mistakeList(answers("w1", "-"))).toEqual(new Set(["w1"]));
    expect(mistakeList(answers("w1", "+-"))).toEqual(new Set(["w1"]));
  });

  it("a word answered only right never joins", () => {
    expect(mistakeList(answers("w1", "+"))).toEqual(new Set());
    expect(mistakeList(answers("w1", "++"))).toEqual(new Set());
  });

  it("leaves after 2 right answers in a row, not after 1", () => {
    expect(mistakeList(answers("w1", "-+"))).toEqual(new Set(["w1"]));
    expect(mistakeList(answers("w1", "-++"))).toEqual(new Set());
    expect(mistakeList(answers("w1", "-+-+"))).toEqual(new Set(["w1"]));
    expect(mistakeList(answers("w1", "-++-"))).toEqual(new Set(["w1"]));
  });

  it("reads the answers in time order, whatever order or offset they come in", () => {
    const list = [
      { vocabId: "w1", correct: true, answeredAt: "2026-11-21T15:00:00.000Z" },
      { vocabId: "w1", correct: true, answeredAt: "2026-11-21T16:00:00.000Z" },
      { vocabId: "w1", correct: false, answeredAt: "2026-11-21T20:11:00+11:00" }, // 09:11Z, the first
    ];
    expect(mistakeList(list)).toEqual(new Set());
    expect(mistakeList([...list.slice(0, 1), list[2]])).toEqual(new Set(["w1"]));
  });

  it("follows each word on its own", () => {
    const list = [...answers("w1", "-"), ...answers("w2", "+"), ...answers("w3", "-++"), ...answers("w1", "+")];
    expect(mistakeList(list)).toEqual(new Set(["w1"]));
  });
});

describe("learnedWords (S5-AC4)", () => {
  // Noon UTC on a day of November 2026: the 23rd is a Monday.
  const on = (day: number, questionType: QuestionType, correct = true, vocabId = "w1") => ({
    vocabId,
    questionType,
    correct,
    answeredAt: `2026-11-${day}T12:00:00.000Z`,
  });
  const chosen = (day: number) => on(day, "EN_TO_NATIVE");
  const typed = (day: number) => on(day, "FILL_TYPING");
  const wrong = (day: number) => on(day, "EN_TO_NATIVE", false);
  const learned = new Set(["w1"]);
  const none = new Set();

  it("is right on 2 different days, at least once by typing", () => {
    expect(learnedWords([chosen(23), on(26, "NATIVE_TO_EN_TYPING")], "UTC")).toEqual(learned);
    expect(learnedWords([typed(23), chosen(26)], "UTC")).toEqual(learned);
  });

  it("is not learned by right answers on one day only", () => {
    expect(learnedWords([chosen(23), typed(23)], "UTC")).toEqual(none);
  });

  it("is not learned by choosing only, on however many days", () => {
    expect(learnedWords([chosen(23), chosen(24), chosen(25)], "UTC")).toEqual(none);
  });

  it("starts the count again on a wrong answer, for both the days and the typing", () => {
    const before = [chosen(23), typed(24), wrong(25)];
    expect(learnedWords(before, "UTC")).toEqual(none);
    expect(learnedWords([...before, chosen(26), typed(26)], "UTC")).toEqual(none); // one day since
    expect(learnedWords([...before, chosen(26), chosen(27)], "UTC")).toEqual(none); // no typing since
    expect(learnedWords([...before, chosen(26), typed(27)], "UTC")).toEqual(learned);
  });

  it("counts days by the learner's clock", () => {
    const list = [
      { ...chosen(23), answeredAt: "2026-11-23T12:00:00.000Z" }, // 23:00 on the 23rd in Sydney
      { ...typed(23), answeredAt: "2026-11-23T14:00:00.000Z" }, // 01:00 on the 24th in Sydney
    ];
    expect(learnedWords(list, "Australia/Sydney")).toEqual(learned);
    expect(learnedWords(list, "UTC")).toEqual(none);
  });

  it("reads the answers in time order and follows each word on its own", () => {
    const list = [
      wrong(27), // the latest, though it comes first
      typed(23),
      chosen(24),
      on(23, "FILL_TYPING", true, "w2"),
      on(24, "EN_TO_NATIVE", true, "w2"),
    ];
    expect(learnedWords(list, "UTC")).toEqual(new Set(["w2"]));
  });
});

const SYDNEY = "Australia/Sydney"; // +11:00 in November and December
const at = (answeredAt: string, correct = true): WordAnswer => ({ vocabId: "w1", correct, answeredAt });

describe("dayOf", () => {
  it("gives the date on the learner's own clock", () => {
    expect(dayOf("2026-12-02T14:30:00.000Z", SYDNEY)).toBe("2026-12-03"); // 01:30 in Sydney
    expect(dayOf("2026-12-02T14:30:00.000Z", "UTC")).toBe("2026-12-02");
  });

  it("writes YYYY-MM-DD whatever the runtime's locale data", () => {
    expect(dayOf("2026-01-05T00:00:00.000Z", "UTC")).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe("finishingAnswer", () => {
  const ans = (questionId: string, answeredAt: string) => ({ questionId, answeredAt });

  it("is the answer that makes every question of the run answered", () => {
    const run = [
      ans("q2", "2026-12-02T01:00:00Z"),
      ans("q1", "2026-12-01T01:00:00Z"),
      ans("q3", "2026-12-03T01:00:00Z"),
    ];
    expect(finishingAnswer(run, 3)).toEqual(ans("q3", "2026-12-03T01:00:00Z"));
  });

  it("counts each question once, right or wrong", () => {
    const run = [ans("q1", "2026-12-01T01:00:00Z"), ans("q1", "2026-12-01T02:00:00Z")];
    expect(finishingAnswer(run, 2)).toBeUndefined();
  });

  it("is undefined while the run is unfinished, or has no answers", () => {
    expect(finishingAnswer([ans("q1", "2026-12-01T01:00:00Z")], 12)).toBeUndefined();
    expect(finishingAnswer([], 1)).toBeUndefined();
  });
});

describe("streak", () => {
  const now = Date.parse("2026-12-03T01:00:00.000Z"); // 12:00 on 3 Dec in Sydney

  it("is 0 with no finished run", () => {
    expect(streak([], SYDNEY, now)).toBe(0);
  });

  it("counts study days in a row ending today", () => {
    const list = [at("2026-12-01T01:00:00Z"), at("2026-12-02T01:00:00Z"), at("2026-12-03T00:30:00Z")];
    expect(streak(list, SYDNEY, now)).toBe(3);
  });

  it("counts several finished runs on one day once", () => {
    const list = [at("2026-12-02T01:00:00Z", false), at("2026-12-02T02:00:00Z"), at("2026-12-03T00:30:00Z", false)];
    expect(streak(list, SYDNEY, now)).toBe(2);
  });

  it("stays alive from yesterday until today's first finished run", () => {
    const list = [at("2026-12-01T01:00:00Z"), at("2026-12-02T01:00:00Z")];
    expect(streak(list, SYDNEY, now)).toBe(2);
  });

  it("a whole missed day sets it back to 0", () => {
    const list = [at("2026-11-30T01:00:00Z"), at("2026-12-01T01:00:00Z")]; // nothing on 2 Dec
    expect(streak(list, SYDNEY, now)).toBe(0);
  });

  it("a gap breaks the run: only the days after it count", () => {
    const list = [
      at("2026-11-29T01:00:00Z"),
      at("2026-12-01T01:00:00Z"),
      at("2026-12-02T01:00:00Z"),
      at("2026-12-03T00:30:00Z"),
    ];
    expect(streak(list, SYDNEY, now)).toBe(3);
  });

  it("a late-night answer counts for that day by the learner's clock", () => {
    const list = [at("2026-12-01T12:30:00Z"), at("2026-12-02T12:30:00Z")]; // 23:30 on 1 Dec and 2 Dec in Sydney
    expect(streak(list, SYDNEY, now)).toBe(2);
    const late = [at("2026-12-01T13:30:00Z"), at("2026-12-02T13:30:00Z")]; // 00:30 on 2 Dec and 3 Dec in Sydney
    expect(streak(late, SYDNEY, now)).toBe(2);
    expect(streak(late, "UTC", now)).toBe(2); // 1 Dec and 2 Dec by UTC, today 3 Dec UTC has none yet
    expect(streak([at("2026-12-02T13:30:00Z")], SYDNEY, now)).toBe(1); // today in Sydney
    expect(streak([at("2026-12-01T13:30:00Z")], SYDNEY, now)).toBe(1); // 2 Dec in Sydney: yesterday
    expect(streak([at("2026-12-01T12:30:00Z")], SYDNEY, now)).toBe(0); // 23:30 on 1 Dec in Sydney: missed 2 Dec
  });
});

describe("answersPerDay", () => {
  const now = Date.parse("2026-12-03T01:00:00.000Z"); // 3 Dec in Sydney

  it("gives the last 7 days, oldest first, today included, with 0 on days without answers", () => {
    const days = answersPerDay([], SYDNEY, now);
    expect(days.map((d) => d.date)).toEqual([
      "2026-11-27",
      "2026-11-28",
      "2026-11-29",
      "2026-11-30",
      "2026-12-01",
      "2026-12-02",
      "2026-12-03",
    ]);
    expect(days.every((d) => d.answers === 0)).toBe(true);
  });

  it("counts every answer on its day by the learner's clock, and leaves out older ones", () => {
    const list = [
      at("2026-11-26T01:00:00Z"), // 26 Nov: before the 7 days
      at("2026-11-27T01:00:00Z", false),
      at("2026-12-02T12:30:00Z"), // 23:30 on 2 Dec in Sydney
      at("2026-12-02T13:30:00Z"), // 00:30 on 3 Dec in Sydney
      at("2026-12-03T00:30:00Z"),
    ];
    const counts = Object.fromEntries(answersPerDay(list, SYDNEY, now).map((d) => [d.date, d.answers]));
    expect(counts).toEqual({
      "2026-11-27": 1,
      "2026-11-28": 0,
      "2026-11-29": 0,
      "2026-11-30": 0,
      "2026-12-01": 0,
      "2026-12-02": 1,
      "2026-12-03": 2,
    });
  });
});

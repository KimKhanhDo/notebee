// A learner's progress (glossary.md, "Progress"), worked out from their answers: per word, and
// the dashboard's study days.
// Used by the mock API today; the backend ports it in P4.
import type { Attempt, DayAnswers } from "../types";

export type WordAnswer = Pick<Attempt, "vocabId" | "correct" | "answeredAt">;

const inTimeOrder = (answers: WordAnswer[]) =>
  [...answers].sort((a, b) => Date.parse(a.answeredAt) - Date.parse(b.answeredAt));

// The mistake list: a word joins when the learner answers it wrong, and leaves after 2 right
// answers in a row. Pass one learner's answers only. Answers from lesson quizzes and reviews count alike.
export function mistakeList(answers: WordAnswer[]): Set<string> {
  const inOrder = inTimeOrder(answers);
  const rightInARow = new Map<string, number>(); // only for words on the list
  for (const a of inOrder) {
    if (!a.correct) rightInARow.set(a.vocabId, 0);
    else if (rightInARow.has(a.vocabId)) {
      const n = rightInARow.get(a.vocabId)! + 1;
      if (n >= 2) rightInARow.delete(a.vocabId);
      else rightInARow.set(a.vocabId, n);
    }
  }
  return new Set(rightInARow.keys());
}

// Learned words: the latest 2 answers by the learner are right. Pass one learner's answers only.
export function learnedWords(answers: WordAnswer[]): Set<string> {
  const latest = new Map<string, boolean[]>(); // the latest 2 marks per word
  for (const a of inTimeOrder(answers)) latest.set(a.vocabId, [...(latest.get(a.vocabId) ?? []), a.correct].slice(-2));
  return new Set([...latest].filter(([, marks]) => marks.length === 2 && marks.every(Boolean)).map(([id]) => id));
}

// The date ("2026-12-03") a moment falls on by the learner's own clock (an IANA time zone).
// Built from its parts, so no locale's date format is relied on.
export function dayOf(at: string | number, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(at));
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)!.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

// The date `n` days before a date. Plain calendar arithmetic, so clock changes do not matter.
function daysBefore(date: string, n: number): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d - n)).toISOString().slice(0, 10);
}

// The answer that finished a quiz run: the one that made every question of the run answered,
// each question counted once, right or wrong. Undefined while the run is unfinished.
export function finishingAnswer<A extends Pick<Attempt, "questionId" | "answeredAt">>(
  runAnswers: A[],
  questionCount: number,
): A | undefined {
  const answered = new Set<string>();
  for (const a of [...runAnswers].sort((x, y) => Date.parse(x.answeredAt) - Date.parse(y.answeredAt))) {
    answered.add(a.questionId);
    if (answered.size >= questionCount) return a;
  }
  return undefined;
}

// The streak: study days in a row ending today, or yesterday until today's first finished run.
// A study day has at least one finished quiz run, of a lesson quiz or a review, counted on the day
// of its last answer. Pass the answers that finished one learner's runs (`finishingAnswer`).
export function streak(finishes: Pick<Attempt, "answeredAt">[], timeZone: string, nowMs = Date.now()): number {
  const studyDays = new Set(finishes.map((a) => dayOf(a.answeredAt, timeZone)));
  const today = dayOf(nowMs, timeZone);
  let day = studyDays.has(today) ? today : daysBefore(today, 1);
  let count = 0;
  while (studyDays.has(day)) {
    count += 1;
    day = daysBefore(day, 1);
  }
  return count;
}

// The number of answers on each of the last 7 days, oldest first, today last.
export function answersPerDay(answers: WordAnswer[], timeZone: string, nowMs = Date.now()): DayAnswers[] {
  const today = dayOf(nowMs, timeZone);
  const days = Array.from({ length: 7 }, (_, i) => daysBefore(today, 6 - i));
  const counts = new Map(days.map((d) => [d, 0]));
  for (const a of answers) {
    const d = dayOf(a.answeredAt, timeZone);
    if (counts.has(d)) counts.set(d, counts.get(d)! + 1);
  }
  return days.map((date) => ({ date, answers: counts.get(date)! }));
}

import { FILL_IN_TYPES } from "../constants/questionTypes";
import type { Attempt, DayAnswers } from "../types";

export type WordAnswer = Pick<Attempt, "vocabId" | "correct" | "answeredAt">;

const inTimeOrder = <A extends WordAnswer>(answers: A[]) =>
  [...answers].sort((a, b) => Date.parse(a.answeredAt) - Date.parse(b.answeredAt));

// Pass one learner's answers only.
export function mistakeList(answers: WordAnswer[]): Set<string> {
  const inOrder = inTimeOrder(answers);
  const rightInARow = new Map<string, number>(); // only for words on the list
  for (const a of inOrder) {
    const right = rightInARow.get(a.vocabId);
    if (!a.correct) rightInARow.set(a.vocabId, 0);
    else if (right !== undefined) {
      if (right + 1 >= 2) rightInARow.delete(a.vocabId);
      else rightInARow.set(a.vocabId, right + 1);
    }
  }
  return new Set(rightInARow.keys());
}

// Pass one learner's answers only.
export function learnedWords(answers: (WordAnswer & Pick<Attempt, "questionType">)[], timeZone: string): Set<string> {
  const rightSinceWrong = new Map<string, typeof answers>();
  for (const a of inTimeOrder(answers))
    rightSinceWrong.set(a.vocabId, a.correct ? [...(rightSinceWrong.get(a.vocabId) ?? []), a] : []);
  const learned = [...rightSinceWrong].filter(
    ([, right]) =>
      right.some((a) => FILL_IN_TYPES.includes(a.questionType)) &&
      new Set(right.map((a) => dayOf(a.answeredAt, timeZone))).size >= 2,
  );
  return new Set(learned.map(([vocabId]) => vocabId));
}

// "2026-12-03". Built from parts, so no locale's date format is relied on.
export function dayOf(at: string | number, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(at));
  const { year, month, day } = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${year}-${month}-${day}`;
}

// UTC arithmetic, so clock changes do not matter.
function daysBefore(date: string, n: number): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d - n)).toISOString().slice(0, 10);
}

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

export function answersPerDay(answers: WordAnswer[], timeZone: string, nowMs = Date.now()): DayAnswers[] {
  const today = dayOf(nowMs, timeZone);
  const counts = new Map(Array.from({ length: 7 }, (_, i) => [daysBefore(today, 6 - i), 0]));
  for (const a of answers) {
    const d = dayOf(a.answeredAt, timeZone);
    const count = counts.get(d);
    if (count !== undefined) counts.set(d, count + 1);
  }
  return [...counts].map(([date, count]) => ({ date, answers: count }));
}

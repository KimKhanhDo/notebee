import type { MockDb } from "../mocks/db";

// Adds words that have no questions yet, at the end of the lesson's word list.
export function addWords(db: MockDb, lessonId: string, count: number): void {
  const { vocab } = db.lessons.find((l) => l.id === lessonId)!;
  const last = vocab.at(-1)!;
  for (let i = 1; i <= count; i++)
    vocab.push({ ...last, id: `${last.id}_${i}`, term: `word ${i}`, order: last.order + i });
}

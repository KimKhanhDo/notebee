import { createDb, type MockDb } from "../mocks/db";

// The fixtures and `count` copies of the first one, "Extra lesson 1" the oldest. All are older than the
// fixtures. `count` is a day of October, so 31 at most.
export function dbWithExtraLessons(count: number): MockDb {
  const db = createDb();
  const base = db.lessons[0];
  for (let i = 1; i <= count; i++) {
    const createdAt = `2026-10-${String(i).padStart(2, "0")}T09:00:00+11:00`;
    db.lessons.push({ ...base, id: `les_x${i}`, title: `Extra lesson ${i}`, createdAt });
  }
  return db;
}

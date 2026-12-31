import { createDb, FRIEND, type MockDb } from "../mocks/db";

// Leaves the db as it is once the owner has turned sharing on and this person has opened the link.
export function shareWith(db: MockDb, personId: string, ...lessonIds: string[]): void {
  for (const id of lessonIds) {
    const lesson = db.lessons.find((l) => l.id === id)!;
    lesson.shareToken ??= `share_${id}`;
    lesson.openedWith = { ...lesson.openedWith, [personId]: lesson.shareToken };
  }
}

// Every fixture lesson, opened by the friend from its share link.
export function sharedDb(): MockDb {
  const db = createDb();
  shareWith(db, FRIEND, ...db.lessons.map((l) => l.id));
  return db;
}

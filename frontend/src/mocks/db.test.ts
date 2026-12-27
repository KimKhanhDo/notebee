import { describe, expect, it } from "vitest";
import { createDb, moveDatesToToday } from "./db";

const DAY_MS = 24 * 60 * 60 * 1000;
const dateIn = (iso: string, timeZone: string) => new Date(iso).toLocaleDateString("en-CA", { timeZone });

describe("moveDatesToToday", () => {
  // 08:00 on 11 December in Ho Chi Minh City; the fixtures' latest answer is at 19:33 in Sydney.
  const now = Date.parse("2026-12-11T01:00:00Z");

  it.each(["Asia/Ho_Chi_Minh", "Australia/Sydney"])("puts the latest answer on today's date in %s", (zone) => {
    const db = createDb();
    moveDatesToToday(db, now, zone);
    const latest = db.attempts.reduce((t, a) => (a.answeredAt > t ? a.answeredAt : t), "");
    expect(dateIn(latest, zone)).toBe(dateIn(new Date(now).toISOString(), zone));
  });

  it("moves every date by the same whole days", () => {
    const db = createDb();
    const lessonBefore = Date.parse(db.lessons[0].createdAt);
    const answersBefore = db.attempts.map((a) => Date.parse(a.answeredAt));
    moveDatesToToday(db, now, "Australia/Sydney");
    const shift = Date.parse(db.lessons[0].createdAt) - lessonBefore;
    expect(shift % DAY_MS).toBe(0);
    expect(db.attempts.map((a, i) => Date.parse(a.answeredAt) - answersBefore[i])).toEqual(
      answersBefore.map(() => shift),
    );
  });
});

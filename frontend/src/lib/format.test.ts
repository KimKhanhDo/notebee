import { describe, expect, it } from "vitest";
import { counted, formatShortDate } from "./format";

describe("counted", () => {
  it("adds an s to the noun unless the count is 1", () => {
    expect(counted(1, "word")).toBe("1 word");
    expect(counted(3, "word")).toBe("3 words");
    expect(counted(0, "word")).toBe("0 words");
  });
});

describe("formatShortDate", () => {
  const now = new Date("2026-12-14T10:00:00+11:00");

  it("shows day and month for a date in this year, with no leading zero", () => {
    expect(formatShortDate("2026-12-08T09:00:00+11:00", now)).toBe("8 Dec");
    expect(formatShortDate("2026-11-21T20:11:00+11:00", now)).toBe("21 Nov");
  });

  it("adds the year for a date in another year", () => {
    expect(formatShortDate("2025-12-08T09:00:00+11:00", now)).toBe("8 Dec 2025");
  });

  it("goes by the viewer's time zone", () => {
    // 22:00 UTC on 31 Dec 2025 is already 1 Jan 2026 in Melbourne (tests pin TZ).
    expect(formatShortDate("2025-12-31T22:00:00Z", now)).toBe("1 Jan");
  });

  it("shows an unparseable date as-is", () => {
    expect(formatShortDate("not a date", now)).toBe("not a date");
  });
});

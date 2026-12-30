const dateFormat = new Intl.DateTimeFormat("en-AU", { day: "numeric", month: "short", year: "numeric" });

const shortFormat = new Intl.DateTimeFormat("en-AU", { day: "numeric", month: "short" });
const yearFormat = new Intl.DateTimeFormat("en-AU", { year: "numeric" });

export function counted(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? "" : "s"}`;
}

// "8 Dec" for a date in this year, "8 Dec 2025" otherwise, in the viewer's time zone (S1 rows).
// An unparseable date shows as-is instead of throwing and breaking the whole list.
export function formatShortDate(iso: string, now: Date = new Date()): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return yearFormat.format(date) === yearFormat.format(now) ? shortFormat.format(date) : dateFormat.format(date);
}

import type { Topic } from "../types";
import { visibleLessons } from "./access";
import { type MockDb, newId } from "./db";

// Each once, ignoring capitals; the first one found gives the spelling.
export function uniqueNames(names: string[]): string[] {
  const byKey = new Map<string, string>();
  for (const name of names) if (!byKey.has(name.toLowerCase())) byKey.set(name.toLowerCase(), name);
  return [...byKey.values()].sort((a, b) => a.localeCompare(b));
}

export const ownTopics = (db: MockDb, ownerId: string): Topic[] =>
  visibleLessons(db, ownerId, "MINE").flatMap((l) => l.topics);

export function resolveTopics(db: MockDb, names: string[], ownerId: string): Topic[] {
  const existing = ownTopics(db, ownerId);
  const seen = new Set<string>();
  const result: Topic[] = [];
  for (const raw of names) {
    const name = raw.trim();
    const key = name.toLowerCase();
    if (!name || seen.has(key)) continue;
    seen.add(key);
    result.push(existing.find((t) => t.name.toLowerCase() === key) ?? { id: newId("top"), name });
  }
  return result;
}

import type { Whose } from "../types";
import type { MockDb, StoredLesson } from "./db";
import { error, notFound } from "./handlers/answers";

// "LOST": this person opened the lesson's share link, which no longer works.
type Access = "OWNER" | "FRIEND" | "LOST" | "NONE";

function accessTo(lesson: StoredLesson, userId: string): Access {
  if (lesson.ownerId === userId) return lesson.deleted ? "NONE" : "OWNER";
  const opened = lesson.openedWith[userId];
  if (opened === undefined) return "NONE";
  return opened === lesson.shareToken ? "FRIEND" : "LOST";
}

export function visibleLessons(db: MockDb, userId: string, whose?: Whose): StoredLesson[] {
  return db.lessons.filter((lesson) => {
    const access = accessTo(lesson, userId);
    if (access === "OWNER") return whose !== "SHARED_WITH_ME";
    return access === "FRIEND" && whose !== "MINE";
  });
}

// The three below give the lesson, or the answer that refuses this person.
export function readable(lesson: StoredLesson | undefined, userId: string, what = "Lesson"): StoredLesson | Response {
  const access = lesson ? accessTo(lesson, userId) : "NONE";
  if (access === "LOST") return noLongerShared();
  if (!lesson || access === "NONE") return notFound(what);
  return lesson;
}

export function owned(lesson: StoredLesson | undefined, userId: string, what?: string): StoredLesson | Response {
  const found = readable(lesson, userId, what);
  if (found instanceof Response || found.ownerId === userId) return found;
  return error("NOT_OWNER", "Only the lesson owner can change this lesson.");
}

export function changeable(lesson: StoredLesson | undefined, userId: string, what?: string): StoredLesson | Response {
  const found = owned(lesson, userId, what);
  if (found instanceof Response || found.status !== "GENERATING_QUIZ") return found;
  return error("QUIZ_BEING_MADE", "The questions are being made. Try again in a minute.");
}

export const noLongerShared = () => error("NO_LONGER_SHARED", "This link no longer works.");

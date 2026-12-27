// Lesson info form: the rules shared by S2 (Add lesson) and S3 edit mode (screens.md, S2-AC1 to S2-AC6, S3-AC12).
import type { UpdateLessonRequest } from "../../types";
import { youtubeEmbedUrl } from "../../lib/lesson";
import type { Lesson, Level, Media } from "../../types";

export const MAX_TOPICS = 5;
export const MAX_DESCRIPTION = 150;

export interface LessonInfoDraft {
  title: string;
  description: string;
  level: Level | ""; // "" until the learner chooses one on S2
  topicNames: string[];
  series: string;
  source: string; // a name or a link
  mediaUrl: string;
}

export type InfoErrors = Partial<Record<"title" | "description" | "level" | "topics", string>>;

export function emptyDraft(): LessonInfoDraft {
  return { title: "", description: "", level: "", topicNames: [], series: "", source: "", mediaUrl: "" };
}

export function draftFromLesson(lesson: Lesson): LessonInfoDraft {
  return {
    title: lesson.title,
    description: lesson.description ?? "",
    level: lesson.level,
    topicNames: lesson.topics.map((t) => t.name),
    series: lesson.series ?? "",
    source: lesson.source ?? "",
    mediaUrl: lesson.media?.url ?? "",
  };
}

// The title is optional only on S2 with a link (the app reads it from the page).
export function validateInfo(d: LessonInfoDraft, { titleRequired = true } = {}): InfoErrors {
  const errors: InfoErrors = {};
  if (titleRequired && !d.title.trim()) errors.title = "Title is required.";
  if (!d.level) errors.level = "Choose a level.";
  if (d.description.trim().length > MAX_DESCRIPTION) errors.description = `At most ${MAX_DESCRIPTION} characters.`;
  if (d.topicNames.length > MAX_TOPICS) errors.topics = `At most ${MAX_TOPICS} topics.`;
  return errors;
}

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

// Ticks a new topic, or the existing one with that name. Refused when empty or 5 are already ticked.
export function addTopic(ticked: string[], name: string): string[] {
  const clean = name.trim();
  if (!clean || ticked.some((t) => sameName(t, clean)) || ticked.length >= MAX_TOPICS) return ticked;
  return [...ticked, clean];
}

// A YouTube link plays in the video player; anything else is treated as audio.
export function mediaFromLink(url: string): Media | undefined {
  const clean = url.trim();
  if (!clean) return undefined;
  return { type: youtubeEmbedUrl(clean) ? "YOUTUBE" : "AUDIO", url: clean };
}

// Only the fields that changed, ready for PATCH /api/lessons/{id}. Empty when nothing changed.
export function infoChanges(lesson: Lesson, d: LessonInfoDraft): UpdateLessonRequest {
  const was = draftFromLesson(lesson);
  const out: UpdateLessonRequest = {};
  const text = (k: "title" | "description" | "series" | "source") =>
    d[k].trim() !== was[k].trim() ? d[k].trim() : undefined;

  const title = text("title");
  if (title !== undefined) out.title = title;
  const description = text("description");
  if (description !== undefined) out.description = description;
  const series = text("series");
  if (series !== undefined) out.series = series;
  const source = text("source");
  if (source !== undefined) out.source = source;
  if (d.level && d.level !== was.level) out.level = d.level;

  const key = (names: string[]) =>
    names
      .map((n) => n.trim().toLowerCase())
      .sort()
      .join("\n");
  if (key(d.topicNames) !== key(was.topicNames)) out.topicNames = d.topicNames.map((n) => n.trim());

  if (d.mediaUrl.trim() !== was.mediaUrl) out.media = mediaFromLink(d.mediaUrl) ?? null;
  return out;
}

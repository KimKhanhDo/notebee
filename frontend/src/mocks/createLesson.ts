import { MAX_TOPICS } from "../constants/limits";
import type { CreateLessonRequest } from "../types";
import { type MockDb, newId, now, type StoredLesson } from "./db";
import { mockNotes, mockPageInfo, type PageInfo } from "./notes";
import { ownTopics, resolveTopics } from "./topics";

function suggestTopics(db: MockDb, names: string[], ownerId: string): string[] {
  const existing = new Set(ownTopics(db, ownerId).map((t) => t.name.toLowerCase()));
  return names.filter((n) => existing.has(n.toLowerCase())).slice(0, MAX_TOPICS);
}

function fillFromPage(body: CreateLessonRequest, page?: PageInfo) {
  return {
    title: body.title?.trim() || page?.title || "",
    series: body.series?.trim() || page?.series,
    source: body.source?.trim() || page?.source,
    media: body.media ?? page?.media,
  };
}

export function lessonFromRequest(db: MockDb, body: CreateLessonRequest, ownerId: string): StoredLesson {
  const t = now();
  const notes = mockNotes(body, t);
  const page = body.transcriptSource === "LINK" ? mockPageInfo(body.link!.trim()) : undefined;
  const topicNames =
    page && body.topicNames.length === 0 ? suggestTopics(db, page.topicNames, ownerId) : body.topicNames;
  return {
    id: newId("les"),
    ownerId,
    openedWith: {},
    ...fillFromPage(body, page),
    link: page && body.link!.trim(),
    level: body.level,
    topics: resolveTopics(db, topicNames, ownerId),
    nativeLanguage: "vi",
    status: "GENERATING_QUIZ",
    transcriptSource: body.transcriptSource,
    ...notes,
    description: body.description?.trim() || page?.description || notes.description,
    createdAt: t,
    updatedAt: t,
  };
}

import { delay, http, HttpResponse } from "msw";
import { API_PATHS } from "../../constants/apiPaths";
import { HTTP_STATUS } from "../../constants/http";
import { MAX_DESCRIPTION, MAX_TOPICS } from "../../constants/limits";
import type { Lesson, LessonSummary, UpdateLessonRequest } from "../../types";
import { wasCancelled } from "../cancel";
import { lessonFromRequest } from "../createLesson";
import { findLesson, now, resolveTopics, toLesson, toSummary } from "../db";
import { has } from "../has";
import { makeQuestions } from "../makeQuestions";
import { badRequest, error, notFound, notOwner, titleRequired, tooManyTopics } from "./answers";
import type { MockContext } from "./context";
import { readLessonRequest } from "./lessonRequest";

export function lessonHandlers({ db, base, options, me, owns }: MockContext) {
  const { notesDelayMs = 0, linkFails = false } = options;
  return [
    http.get(`${base}${API_PATHS.lessons}`, async ({ request }) => {
      await delay();
      const p = new URL(request.url).searchParams;
      const q = p.get("q")?.trim().toLowerCase();
      const level = p.get("level");
      const topic = p.get("topic")?.toLowerCase();
      const series = p.get("series")?.toLowerCase();
      const lessons = db.lessons.filter(
        (l) =>
          (!level || l.level === level) &&
          (!topic || l.topics.some((t) => t.name.toLowerCase() === topic)) &&
          (!series || l.series?.toLowerCase() === series) &&
          (!q || has(l.title, q)),
      );
      const sorted = [...lessons].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      return HttpResponse.json<LessonSummary[]>(sorted.map((l) => toSummary(db, l, me().id)));
    }),

    http.post(`${base}${API_PATHS.lessons}`, async ({ request }) => {
      if (!me().canAddLessons) return error(HTTP_STATUS.FORBIDDEN, "Only a lesson owner can add lessons.");
      await delay(notesDelayMs);
      if (wasCancelled(request)) return error(HTTP_STATUS.CLIENT_CLOSED_REQUEST, "Cancelled");
      const body = await readLessonRequest(request, linkFails);
      if (body instanceof Response) return body;
      const lesson = lessonFromRequest(db, body, me().id);
      db.lessons.push(lesson);
      const created = toLesson(db, lesson, me().id);
      void makeQuestions(db, lesson, options);
      return HttpResponse.json<Lesson>(created, { status: HTTP_STATUS.CREATED });
    }),

    http.get(`${base}${API_PATHS.lesson(":id")}`, async ({ params }) => {
      await delay();
      const lesson = findLesson(db, String(params.id));
      return lesson ? HttpResponse.json<Lesson>(toLesson(db, lesson, me().id)) : notFound("Lesson");
    }),

    http.patch(`${base}${API_PATHS.lesson(":id")}`, async ({ params, request }) => {
      await delay();
      const lesson = findLesson(db, String(params.id));
      if (!lesson) return notFound("Lesson");
      if (!owns(lesson)) return notOwner();
      const { topicNames, media, ...rest } = (await request.json()) as UpdateLessonRequest;
      if (topicNames && topicNames.length > MAX_TOPICS) return tooManyTopics();
      if (rest.title !== undefined && !rest.title.trim()) return titleRequired();
      if (rest.description && rest.description.length > MAX_DESCRIPTION)
        return badRequest(`Description is at most ${MAX_DESCRIPTION} characters`);
      Object.assign(lesson, rest, { updatedAt: now() });
      for (const key of ["description", "series", "source", "summary"] as const)
        if (lesson[key] === "") delete lesson[key];
      if (media === null) delete lesson.media;
      else if (media) lesson.media = media;
      if (topicNames) lesson.topics = resolveTopics(db, topicNames, lesson.ownerId);
      return HttpResponse.json<Lesson>(toLesson(db, lesson, me().id));
    }),
  ];
}

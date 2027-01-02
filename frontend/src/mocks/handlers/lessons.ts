import { delay, http, HttpResponse } from "msw";
import { API_PATHS } from "../../constants/apiPaths";
import { HTTP_STATUS } from "../../constants/http";
import type { Lesson, LessonList, UpdateLessonRequest } from "../../types";
import { changeable, readable, visibleLessons } from "../access";
import { wasCancelled } from "../cancel";
import { lessonFromRequest } from "../createLesson";
import { findLesson, now } from "../db";
import { has } from "../has";
import { toLesson, toSummary } from "../lessonViews";
import { aiRefusal, recordAiUse, recordKeyUse } from "../limits";
import { makeQuestions } from "../makeQuestions";
import { resolveTopics } from "../topics";
import { titleRequired } from "./answers";
import type { MockContext } from "./context";
import { badInfo, badLevel, readLessonRequest } from "./lessonRequest";
import { pageIn, timeZoneIn, whoseIn } from "./query";

// Never `link`, `ownerId` or `shareToken`. `media` and `topicNames` are handled on their own.
const PLAIN_FIELDS = ["title", "description", "level", "series", "source", "summary", "grammar", "tips"];

export function lessonHandlers({ db, base, options, me }: MockContext) {
  const { notesDelayMs = 0, linkFails = false } = options;
  return [
    http.get(`${base}${API_PATHS.lessons}`, async ({ request }) => {
      await delay();
      const whose = whoseIn(request);
      if (whose instanceof Response) return whose;
      const pages = pageIn(request);
      if (pages instanceof Response) return pages;
      const p = new URL(request.url).searchParams;
      const q = p.get("q")?.trim().toLowerCase();
      const level = p.get("level") ?? undefined;
      const refused = badLevel(level);
      if (refused) return refused;
      const topic = p.get("topic")?.toLowerCase();
      const series = p.get("series")?.toLowerCase();
      const lessons = visibleLessons(db, me().id, whose).filter(
        (l) =>
          (!level || l.level === level) &&
          (!topic || l.topics.some((t) => t.name.toLowerCase() === topic)) &&
          (!series || l.series?.toLowerCase() === series) &&
          (!q || has(l.title, q)),
      );
      lessons.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      const answered = pages ? lessons.slice((pages.page - 1) * pages.pageSize, pages.page * pages.pageSize) : lessons;
      return HttpResponse.json<LessonList>({
        lessons: answered.map((l) => toSummary(db, l, me().id)),
        total: lessons.length,
      });
    }),

    http.post(`${base}${API_PATHS.lessons}`, async ({ request }) => {
      const timeZone = timeZoneIn(request);
      if (timeZone instanceof Response) return timeZone;
      const userId = me().id;
      const body = await readLessonRequest(request, { linkFails, ownKey: !!db.aiKeys[userId] });
      if (body instanceof Response) return body;
      recordKeyUse(db, userId, options);
      const refused = aiRefusal(db, userId, options, { kind: "LESSON", timeZone });
      if (refused) return refused;
      // A try counts once the AI starts, so also when the lesson is then cancelled.
      recordAiUse(db, userId, "LESSON_TRY");
      await delay(notesDelayMs);
      // The contract has no code for this: nobody reads the answer.
      if (wasCancelled(request)) return new Response(null, { status: HTTP_STATUS.CLIENT_CLOSED_REQUEST });
      const lesson = lessonFromRequest(db, body, userId);
      db.lessons.push(lesson);
      recordAiUse(db, userId, "LESSON");
      const created = toLesson(db, lesson, userId);
      void makeQuestions(db, lesson, options);
      return HttpResponse.json<Lesson>(created, { status: HTTP_STATUS.CREATED });
    }),

    http.get(`${base}${API_PATHS.lesson(":id")}`, async ({ params }) => {
      await delay();
      const lesson = readable(findLesson(db, String(params.id)), me().id);
      if (lesson instanceof Response) return lesson;
      return HttpResponse.json<Lesson>(toLesson(db, lesson, me().id));
    }),

    http.patch(`${base}${API_PATHS.lesson(":id")}`, async ({ params, request }) => {
      await delay();
      const lesson = changeable(findLesson(db, String(params.id)), me().id);
      if (lesson instanceof Response) return lesson;
      const changes = (await request.json()) as UpdateLessonRequest;
      const { title, topicNames, media } = changes;
      if (title !== undefined && !title.trim()) return titleRequired();
      const refused = badInfo(changes);
      if (refused) return refused;
      const plain = Object.entries(changes).filter(([key]) => PLAIN_FIELDS.includes(key));
      Object.assign(lesson, Object.fromEntries(plain), { updatedAt: now() });
      for (const key of ["description", "series", "source", "summary"] as const)
        if (lesson[key] === "") delete lesson[key];
      if (media === null) delete lesson.media;
      else if (media) lesson.media = media;
      if (topicNames) lesson.topics = resolveTopics(db, topicNames, lesson.ownerId);
      return HttpResponse.json<Lesson>(toLesson(db, lesson, me().id));
    }),

    http.delete(`${base}${API_PATHS.lesson(":id")}`, async ({ params }) => {
      await delay();
      const lesson = changeable(findLesson(db, String(params.id)), me().id);
      if (lesson instanceof Response) return lesson;
      // Kept: answers on it still count for progress.
      lesson.deleted = true;
      delete lesson.shareToken;
      return new HttpResponse(null, { status: HTTP_STATUS.NO_CONTENT });
    }),
  ];
}

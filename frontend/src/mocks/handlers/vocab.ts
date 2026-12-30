import { delay, http, HttpResponse } from "msw";
import { API_PATHS } from "../../constants/apiPaths";
import { HTTP_STATUS } from "../../constants/http";
import type { VocabEntry, VocabInput } from "../../types";
import { changeable } from "../access";
import { findLesson, findVocabOwner, newId, now } from "../db";
import { notFound } from "./answers";
import type { MockContext } from "./context";

export function vocabHandlers({ db, base, me }: MockContext) {
  return [
    http.post(`${base}${API_PATHS.lessonVocab(":id")}`, async ({ params, request }) => {
      await delay();
      const lesson = changeable(findLesson(db, String(params.id)), me().id);
      if (lesson instanceof Response) return lesson;
      const input = (await request.json()) as VocabInput;
      const t = now();
      const entry: VocabEntry = {
        ...input,
        id: newId("voc"),
        fromSource: false,
        order: Math.max(0, ...lesson.vocab.map((v) => v.order)) + 1,
        createdAt: t,
        updatedAt: t,
      };
      lesson.vocab.push(entry);
      lesson.updatedAt = t;
      return HttpResponse.json<VocabEntry>(entry, { status: HTTP_STATUS.CREATED });
    }),

    http.patch(`${base}${API_PATHS.vocab(":id")}`, async ({ params, request }) => {
      await delay();
      const id = String(params.id);
      const lesson = changeable(findVocabOwner(db, id), me().id, "Word");
      if (lesson instanceof Response) return lesson;
      const entry = lesson.vocab.find((v) => v.id === id);
      if (!entry) return notFound("Word");
      const input = (await request.json()) as Partial<VocabInput>;
      const t = now();
      Object.assign(entry, input, { updatedAt: t });
      lesson.updatedAt = t;
      for (const q of db.questions) if (q.vocabId === id) q.stale = true;
      return HttpResponse.json<VocabEntry>(entry);
    }),

    http.delete(`${base}${API_PATHS.vocab(":id")}`, async ({ params }) => {
      await delay();
      const id = String(params.id);
      const lesson = changeable(findVocabOwner(db, id), me().id, "Word");
      if (lesson instanceof Response) return lesson;
      lesson.vocab = lesson.vocab.filter((v) => v.id !== id);
      lesson.updatedAt = now();
      db.questions = db.questions.filter((q) => q.vocabId !== id);
      return new HttpResponse(null, { status: HTTP_STATUS.NO_CONTENT });
    }),
  ];
}

import { delay, http, HttpResponse } from "msw";
import { API_PATHS } from "../../constants/apiPaths";
import { HTTP_STATUS } from "../../constants/http";
import { MAX_DETAIL, MAX_GROUP_NAME, MAX_TERM } from "../../constants/limits";
import { PARTS_OF_SPEECH } from "../../lib/partOfSpeech";
import type { VocabEntry, VocabInput } from "../../types";
import { changeable } from "../access";
import { findLesson, findVocabOwner, newId, now } from "../db";
import { badRequest, notFound, tooLongText } from "./answers";
import type { MockContext } from "./context";

const REQUIRED = ["term", "partOfSpeech", "meaning", "exampleExtra", "groupName"] as const;

// The checks that adding and changing a word share. A field that is left out passes.
function badWord(word: Partial<VocabInput>): Response | undefined {
  const { term, partOfSpeech, meaning, exampleFromLesson, exampleExtra, groupName } = word;
  if (term === "") return badRequest("The word or phrase is empty");
  if (partOfSpeech !== undefined && !PARTS_OF_SPEECH.includes(partOfSpeech)) return badRequest("Unknown word type");
  return tooLongText([
    ["A word or phrase", MAX_TERM, term],
    ["A meaning or example", MAX_DETAIL, meaning, exampleFromLesson, exampleExtra],
    ["A group name", MAX_GROUP_NAME, groupName],
  ]);
}

export function vocabHandlers({ db, base, me }: MockContext) {
  return [
    http.post(`${base}${API_PATHS.lessonVocab(":id")}`, async ({ params, request }) => {
      await delay();
      const lesson = changeable(findLesson(db, String(params.id)), me().id);
      if (lesson instanceof Response) return lesson;
      const input = (await request.json()) as VocabInput;
      if (REQUIRED.some((key) => typeof input[key] !== "string")) return badRequest(`Required: ${REQUIRED.join(", ")}`);
      const refused = badWord(input);
      if (refused) return refused;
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
      if (Object.keys(input).length === 0) return badRequest("There is nothing to change");
      const refused = badWord(input);
      if (refused) return refused;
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

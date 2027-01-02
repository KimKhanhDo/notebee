import { http, HttpResponse } from "msw";
import { API_PATHS } from "../../constants/apiPaths";
import type { GenerateQuizResponse } from "../../types";
import { changeable } from "../access";
import { findLesson, vocabNeedingQuestions } from "../db";
import { toLesson } from "../lessonViews";
import { aiRefusal, recordAiUse, recordKeyUse } from "../limits";
import { makeQuestions } from "../makeQuestions";
import { error } from "./answers";
import type { MockContext } from "./context";
import { timeZoneIn } from "./query";

export function generateQuizHandlers({ db, base, options, me }: MockContext) {
  return [
    http.post(`${base}${API_PATHS.generateQuiz(":id")}`, async ({ params, request }) => {
      const userId = me().id;
      const lesson = changeable(findLesson(db, String(params.id)), userId);
      if (lesson instanceof Response) return lesson;
      const timeZone = timeZoneIn(request);
      if (timeZone instanceof Response) return timeZone;
      const needed = vocabNeedingQuestions(db, lesson).length > 0;
      // A FAILED lesson was already counted, so its "Create quiz" has a limit of its own.
      const kind = lesson.status === "READY" ? "REMAKE" : "CREATE_QUIZ";
      if (needed) recordKeyUse(db, userId, options);
      const refused = needed ? aiRefusal(db, userId, options, { kind, timeZone }) : undefined;
      if (refused) return refused;
      // "Create quiz" counts whether it succeeds or not, new questions only when they are made.
      if (needed && kind === "CREATE_QUIZ") recordAiUse(db, userId, kind);
      const ids = await makeQuestions(db, lesson, options);
      if (!ids) return error("AI_FAILED", "Could not make the questions.");
      if (needed && kind === "REMAKE") recordAiUse(db, userId, kind);
      return HttpResponse.json<GenerateQuizResponse>({
        lesson: toLesson(db, lesson, userId),
        generatedVocabIds: ids,
      });
    }),
  ];
}

import { delay, http, HttpResponse } from "msw";
import { API_PATHS } from "../../constants/apiPaths";
import { HTTP_STATUS } from "../../constants/http";
import { isQuizMode } from "../../features/quiz/modes";
import type { ReviewRun, ReviewWordCounts, StartReviewRequest } from "../../types";
import { drawReview, isReviewChoice, reviewWordCounts } from "../review";
import { startRun } from "../startRun";
import { badMode, badRequest, error } from "./answers";
import type { MockContext } from "./context";

export function reviewHandlers({ db, base, me }: MockContext) {
  return [
    http.get(`${base}${API_PATHS.reviewWordCounts}`, async () => {
      await delay();
      return HttpResponse.json<ReviewWordCounts>(reviewWordCounts(db, me().id));
    }),

    http.post(`${base}${API_PATHS.review}`, async ({ request }) => {
      await delay();
      const { choice, mode, lessonIds } = (await request.json()) as StartReviewRequest;
      if (!isReviewChoice(choice)) return badRequest("Unknown review choice");
      if (!isQuizMode(mode)) return badMode();
      if (lessonIds !== undefined && !(Array.isArray(lessonIds) && lessonIds.every((id) => typeof id === "string")))
        return badRequest("lessonIds must be a list of lesson ids");
      if (choice === "PICKED_LESSONS" && !lessonIds?.length) return badRequest("Pick at least one lesson");
      const { questions, vocab } = drawReview(db, me().id, choice, mode, lessonIds);
      if (questions.length === 0) return error("NO_QUESTIONS", "There is nothing to review here yet");
      const session = startRun(db, { userId: me().id, mode }, questions);
      return HttpResponse.json<ReviewRun>({ sessionId: session.id, questions, vocab }, { status: HTTP_STATUS.CREATED });
    }),
  ];
}

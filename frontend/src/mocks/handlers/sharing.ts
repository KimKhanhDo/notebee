import { delay, http, HttpResponse } from "msw";
import { API_PATHS } from "../../constants/apiPaths";
import { HTTP_STATUS } from "../../constants/http";
import type { OpenedLesson, OpenShareLinkRequest, ShareLink } from "../../types";
import { noLongerShared, owned } from "../access";
import { findLesson, newId } from "../db";
import { badRequest } from "./answers";
import type { MockContext } from "./context";

export function sharingHandlers({ db, base, me }: MockContext) {
  return [
    http.put(`${base}${API_PATHS.share(":id")}`, async ({ params }) => {
      await delay();
      const lesson = owned(findLesson(db, String(params.id)), me().id);
      if (lesson instanceof Response) return lesson;
      lesson.shareToken ??= newId("share");
      return HttpResponse.json<ShareLink>({ shareToken: lesson.shareToken });
    }),

    http.delete(`${base}${API_PATHS.share(":id")}`, async ({ params }) => {
      await delay();
      const lesson = owned(findLesson(db, String(params.id)), me().id);
      if (lesson instanceof Response) return lesson;
      delete lesson.shareToken;
      return new HttpResponse(null, { status: HTTP_STATUS.NO_CONTENT });
    }),

    http.post(`${base}${API_PATHS.sharedLessons}`, async ({ request }) => {
      await delay();
      const { shareToken } = (await request.json()) as OpenShareLinkRequest;
      // Without this check, no token would match every lesson that is not shared.
      if (!shareToken) return badRequest("shareToken is required");
      const lesson = db.lessons.find((l) => l.shareToken === shareToken);
      if (!lesson) return noLongerShared();
      if (lesson.ownerId !== me().id) lesson.openedWith[me().id] = shareToken;
      return HttpResponse.json<OpenedLesson>({ lessonId: lesson.id });
    }),
  ];
}

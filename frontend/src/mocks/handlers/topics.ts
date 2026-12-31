import { delay, http, HttpResponse } from "msw";
import { API_PATHS } from "../../constants/apiPaths";
import { visibleLessons } from "../access";
import type { StoredLesson } from "../db";
import { uniqueNames } from "../topics";
import type { MockContext } from "./context";
import { whoseIn } from "./query";

export function topicHandlers({ db, base, me }: MockContext) {
  const names = (path: string, namesOf: (lesson: StoredLesson) => string[]) =>
    http.get(`${base}${path}`, async ({ request }) => {
      await delay();
      const whose = whoseIn(request);
      if (whose instanceof Response) return whose;
      return HttpResponse.json<string[]>(uniqueNames(visibleLessons(db, me().id, whose).flatMap(namesOf)));
    });
  return [
    names(API_PATHS.topics, (l) => l.topics.map((t) => t.name)),
    names(API_PATHS.series, (l) => (l.series ? [l.series] : [])),
  ];
}

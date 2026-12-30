import { delay, http, HttpResponse } from "msw";
import { API_PATHS } from "../../constants/apiPaths";
import type { Topic } from "../../types";
import { allTopics } from "../db";
import { has } from "../has";
import type { MockContext } from "./context";

export function topicHandlers({ db, base }: MockContext) {
  return [
    http.get(`${base}${API_PATHS.topics}`, async ({ request }) => {
      await delay();
      const q = new URL(request.url).searchParams.get("q")?.trim().toLowerCase() ?? "";
      return HttpResponse.json<Topic[]>(allTopics(db).filter((t) => has(t.name, q) || !q));
    }),

    http.get(`${base}${API_PATHS.series}`, async ({ request }) => {
      await delay();
      const q = new URL(request.url).searchParams.get("q")?.trim().toLowerCase() ?? "";
      const names = [...new Set(db.lessons.map((l) => l.series).filter((s): s is string => !!s))];
      return HttpResponse.json<string[]>(names.filter((s) => has(s, q) || !q));
    }),
  ];
}

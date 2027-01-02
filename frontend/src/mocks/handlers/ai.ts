import { delay, http, HttpResponse } from "msw";
import { API_PATHS } from "../../constants/apiPaths";
import { HTTP_STATUS } from "../../constants/http";
import { MAX_AI_KEY } from "../../constants/limits";
import type { AiUsage, SaveAiKeyRequest, SavedAiKey } from "../../types";
import { aiUsage } from "../limits";
import { badRequest, error, tooLongText } from "./answers";
import type { MockContext } from "./context";
import { timeZoneIn } from "./query";

export function aiHandlers({ db, base, options, me }: MockContext) {
  return [
    http.get(`${base}${API_PATHS.aiUsage}`, async ({ request }) => {
      await delay();
      const timeZone = timeZoneIn(request);
      if (timeZone instanceof Response) return timeZone;
      return HttpResponse.json<AiUsage>(aiUsage(db, me().id, timeZone, options));
    }),

    http.put(`${base}${API_PATHS.aiKey}`, async ({ request }) => {
      await delay();
      const { key } = (await request.json()) as SaveAiKeyRequest;
      if (!key) return badRequest("key is required");
      const refused = tooLongText([["A key", MAX_AI_KEY, key]]);
      if (refused) return refused;
      // Stands for a check that cannot be made, so S8 can be tried.
      if (key.includes("unreachable")) return error("AI_FAILED", "Could not reach the AI.");
      if (!key.startsWith("sk-ant-")) return error("AI_KEY_NOT_WORKING", "This key does not work.");
      const saved: SavedAiKey = { provider: "ANTHROPIC", maskedKey: `sk-ant-...${key.slice(-4)}`, works: true };
      db.aiKeys[me().id] = saved;
      return HttpResponse.json<SavedAiKey>(saved);
    }),

    http.delete(`${base}${API_PATHS.aiKey}`, async () => {
      await delay();
      delete db.aiKeys[me().id];
      return new HttpResponse(null, { status: HTTP_STATUS.NO_CONTENT });
    }),
  ];
}

import { delay, http, HttpResponse } from "msw";
import { API_PATHS } from "../../constants/apiPaths";
import type { Dashboard } from "../../types";
import { dashboard } from "../dashboard";
import type { MockContext } from "./context";
import { timeZoneIn } from "./query";

export function dashboardHandlers({ db, base, me }: MockContext) {
  return [
    http.get(`${base}${API_PATHS.dashboard}`, async ({ request }) => {
      await delay();
      const timeZone = timeZoneIn(request);
      if (timeZone instanceof Response) return timeZone;
      return HttpResponse.json<Dashboard>(dashboard(db, me().id, timeZone));
    }),
  ];
}

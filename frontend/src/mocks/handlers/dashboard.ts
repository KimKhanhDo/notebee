import { delay, http, HttpResponse } from "msw";
import { API_PATHS } from "../../constants/apiPaths";
import type { Dashboard } from "../../types";
import { dashboard, isTimeZone } from "../dashboard";
import { badRequest } from "./answers";
import type { MockContext } from "./context";

export function dashboardHandlers({ db, base, me }: MockContext) {
  return [
    http.get(`${base}${API_PATHS.dashboard}`, async ({ request }) => {
      await delay();
      const timeZone = new URL(request.url).searchParams.get("timeZone");
      if (!isTimeZone(timeZone)) return badRequest("timeZone must be an IANA time zone, e.g. Australia/Sydney");
      return HttpResponse.json<Dashboard>(dashboard(db, me().id, timeZone));
    }),
  ];
}

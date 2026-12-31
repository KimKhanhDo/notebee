import type { Whose } from "../../types";
import { isTimeZone } from "../dashboard";
import { badRequest } from "./answers";

export function timeZoneIn(request: Request): string | Response {
  const zone = new URL(request.url).searchParams.get("timeZone");
  return isTimeZone(zone) ? zone : badRequest("timeZone must be an IANA time zone, e.g. Australia/Sydney");
}

export function whoseIn(request: Request): Whose | undefined | Response {
  const whose = new URL(request.url).searchParams.get("whose") ?? undefined;
  if (whose === undefined || whose === "MINE" || whose === "SHARED_WITH_ME") return whose;
  return badRequest("whose must be MINE or SHARED_WITH_ME");
}

import type { PageRequest } from "../../api/client";
import type { Whose } from "../../types";
import { isTimeZone } from "../dashboard";
import { badRequest } from "./answers";

export function timeZoneIn(request: Request): string | Response {
  const zone = new URL(request.url).searchParams.get("timeZone");
  return isTimeZone(zone) ? zone : badRequest("timeZone must be an IANA time zone, e.g. Australia/Sydney");
}

const FROM_1 = /^[1-9]\d*$/;

// Undefined when the whole list is asked for.
export function pageIn(request: Request): Required<PageRequest> | undefined | Response {
  const params = new URL(request.url).searchParams;
  const page = params.get("page");
  const pageSize = params.get("pageSize");
  if (page === null && pageSize === null) return undefined;
  if (!FROM_1.test(page ?? "") || !FROM_1.test(pageSize ?? ""))
    return badRequest("page and pageSize are sent together, each a whole number from 1");
  return { page: Number(page), pageSize: Number(pageSize) };
}

export function whoseIn(request: Request): Whose | undefined | Response {
  const whose = new URL(request.url).searchParams.get("whose") ?? undefined;
  if (whose === undefined || whose === "MINE" || whose === "SHARED_WITH_ME") return whose;
  return badRequest("whose must be MINE or SHARED_WITH_ME");
}

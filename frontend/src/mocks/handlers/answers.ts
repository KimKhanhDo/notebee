import { HTTP_STATUS } from "../../constants/http";
import type { ApiError, ErrorCode } from "../../types";

const STATUS_OF: Record<ErrorCode, number> = {
  INVALID_REQUEST: HTTP_STATUS.BAD_REQUEST,
  NO_QUESTIONS: HTTP_STATUS.BAD_REQUEST,
  NOT_SIGNED_IN: HTTP_STATUS.UNAUTHORIZED,
  GOOGLE_SIGN_IN_FAILED: HTTP_STATUS.UNAUTHORIZED,
  NOT_OWNER: HTTP_STATUS.FORBIDDEN,
  NOT_FOUND: HTTP_STATUS.NOT_FOUND,
  QUIZ_BEING_MADE: HTTP_STATUS.CONFLICT,
  RUN_CHANGED: HTTP_STATUS.CONFLICT,
  NO_LONGER_SHARED: HTTP_STATUS.GONE,
  FILE_TOO_LARGE: HTTP_STATUS.CONTENT_TOO_LARGE,
  TEXT_TOO_LONG: HTTP_STATUS.CONTENT_TOO_LARGE,
  TOO_MANY_WORDS: HTTP_STATUS.CONTENT_TOO_LARGE,
  PAGE_NOT_READABLE: HTTP_STATUS.UNPROCESSABLE_ENTITY,
  PDF_NOT_READABLE: HTTP_STATUS.UNPROCESSABLE_ENTITY,
  AI_KEY_NOT_WORKING: HTTP_STATUS.UNPROCESSABLE_ENTITY,
  NO_FREE_LESSONS_LEFT: HTTP_STATUS.TOO_MANY_REQUESTS,
  NO_TRIES_LEFT: HTTP_STATUS.TOO_MANY_REQUESTS,
  NO_REMAKES_LEFT: HTTP_STATUS.TOO_MANY_REQUESTS,
  MONTHLY_BUDGET_USED_UP: HTTP_STATUS.TOO_MANY_REQUESTS,
  AI_FAILED: HTTP_STATUS.SERVICE_UNAVAILABLE,
  SERVER_ERROR: HTTP_STATUS.INTERNAL_SERVER_ERROR,
};

// Plain Response, so the handler's typed body stays the success DTO.
export const error = (code: ErrorCode, message: string) =>
  Response.json({ code, message } satisfies ApiError, { status: STATUS_OF[code] });
export const notFound = (what: string) => error("NOT_FOUND", `${what} not found`);
export const badRequest = (message: string) => error("INVALID_REQUEST", message);
// Refuses the first text that is longer than the contract allows.
export function tooLongText(limits: [name: string, max: number, ...texts: (string | undefined)[]][]) {
  for (const [name, max, ...texts] of limits)
    if (texts.some((text) => text && text.length > max)) return badRequest(`${name} is at most ${max} characters`);
  return undefined;
}
export const badMode = () => badRequest("mode must be MULTIPLE_CHOICE, FILL_IN or MIXED");
export const titleRequired = () => badRequest("Title is required");

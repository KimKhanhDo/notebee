import { HTTP_STATUS } from "../../constants/http";
import { MAX_TOPICS } from "../../constants/limits";
import type { ApiError } from "../../types";

// Plain Response, so the handler's typed body stays the success DTO.
export const error = (status: number, message: string) => Response.json({ message } satisfies ApiError, { status });
export const notFound = (what: string) => error(HTTP_STATUS.NOT_FOUND, `${what} not found`);
export const badRequest = (message: string) => error(HTTP_STATUS.BAD_REQUEST, message);
export const badMode = () => badRequest("mode must be MULTIPLE_CHOICE, FILL_IN or MIXED");
export const tooManyTopics = () => badRequest(`At most ${MAX_TOPICS} topics`);
export const titleRequired = () => badRequest("Title is required");
export const INVITE_ONLY = "This app is invite only. Ask admin for an invite.";
export const notOwner = () => error(HTTP_STATUS.FORBIDDEN, "Only the lesson owner can change this lesson.");

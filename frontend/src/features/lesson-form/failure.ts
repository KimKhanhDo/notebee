import { ApiError } from "../../api/http";
import { HTTP_STATUS } from "../../constants/http";
import type { TranscriptSource } from "../../types";

export interface Failure {
  title: string;
  text: string;
  unreadable?: boolean; // the page could not be read: the link gets a red outline, two ways a blue one
}

const UNREADABLE_PAGE: Failure = {
  title: "Could not read this page.",
  text: "Paste the transcript or upload a PDF instead.",
  unreadable: true,
};

export function failureOf(error: Error, source: TranscriptSource): Failure {
  if (source === "LINK" && error instanceof ApiError && error.status === HTTP_STATUS.UNPROCESSABLE_ENTITY)
    return UNREADABLE_PAGE;
  return { title: "Could not create the lesson.", text: error.message };
}

import { ApiError } from "../../api/http";

export interface Failure {
  title: string;
  text: string;
  unreadable?: boolean; // the page could not be read
  noFreeLesson?: boolean; // the last free lesson of the day was already used
}

const UNREADABLE_PAGE: Failure = {
  title: "Could not read this page.",
  text: "Paste the transcript or upload a PDF instead.",
  unreadable: true,
};

export function failureOf(error: Error): Failure {
  if (error instanceof ApiError && error.code === "PAGE_NOT_READABLE") return UNREADABLE_PAGE;
  const noFreeLesson = error instanceof ApiError && error.code === "NO_FREE_LESSONS_LEFT";
  return { title: "Could not create the lesson.", text: error.message, noFreeLesson };
}

export function isTooLong(error: Error): boolean {
  return error instanceof ApiError && (error.code === "TEXT_TOO_LONG" || error.code === "TOO_MANY_WORDS");
}

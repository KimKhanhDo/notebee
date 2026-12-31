import { ApiError } from "../../api/http";

export interface Failure {
  title: string;
  text: string;
  unreadable?: boolean; // the page could not be read
}

const UNREADABLE_PAGE: Failure = {
  title: "Could not read this page.",
  text: "Paste the transcript or upload a PDF instead.",
  unreadable: true,
};

export function failureOf(error: Error): Failure {
  if (error instanceof ApiError && error.code === "PAGE_NOT_READABLE") return UNREADABLE_PAGE;
  return { title: "Could not create the lesson.", text: error.message };
}

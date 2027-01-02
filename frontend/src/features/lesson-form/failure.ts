import { isKeyRefused } from "../../api/queries";
import { ApiError } from "../../api/http";

export interface Failure {
  title: string;
  text: string;
  unreadable?: boolean; // the page could not be read
  noFreeLesson?: boolean; // today's free lessons or the month's budget are used up
  noTriesLeft?: boolean; // today's tries are used up
  keyRefused?: boolean; // the learner's own AI key no longer works
}

const UNREADABLE_PAGE: Failure = {
  title: "Could not read this page.",
  text: "Paste the transcript or upload a PDF instead.",
  unreadable: true,
};

const REFUSED_KEY: Failure = {
  title: "Your AI key does not work any more",
  text: 'No lesson was made. Check your key in Settings, then press "Create lesson" again.',
  keyRefused: true,
};

const NO_TRIES_LEFT: Failure = {
  title: "You have tried too many times today",
  text: "Come back tomorrow, or add your own AI key.",
  noTriesLeft: true,
};

export function failureOf(error: Error): Failure {
  if (error instanceof ApiError && error.code === "PAGE_NOT_READABLE") return UNREADABLE_PAGE;
  if (isKeyRefused(error)) return REFUSED_KEY;
  if (error instanceof ApiError && error.code === "NO_TRIES_LEFT") return NO_TRIES_LEFT;
  const noFreeLesson =
    error instanceof ApiError && (error.code === "NO_FREE_LESSONS_LEFT" || error.code === "MONTHLY_BUDGET_USED_UP");
  return { title: "Could not create the lesson.", text: error.message, noFreeLesson };
}

export function isTooLong(error: Error): boolean {
  return error instanceof ApiError && (error.code === "TEXT_TOO_LONG" || error.code === "TOO_MANY_WORDS");
}

// The S1 status pill (screens.md, S1-AC2 to S1-AC5 and S1-AC10): one look for every state.
// "No quiz yet" until the lesson is READY (S3 tells being made from failed), then the
// learner's last score ("Last score 40%") while their latest run is unfinished, "Completed" once it is done.
import type { LessonSummary } from "../../types";

export interface LessonStatusPill {
  kind: "none" | "score" | "done";
  label: string;
}

export function lessonStatus(
  lesson: Pick<LessonSummary, "status" | "lastScorePercent" | "lastSessionFinished">,
): LessonStatusPill | undefined {
  if (lesson.status !== "READY") return { kind: "none", label: "No quiz yet" };
  if (lesson.lastScorePercent === undefined) return undefined;
  return lesson.lastSessionFinished
    ? { kind: "done", label: "Completed" }
    : { kind: "score", label: `Last score ${lesson.lastScorePercent}%` };
}

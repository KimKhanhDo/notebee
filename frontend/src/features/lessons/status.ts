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

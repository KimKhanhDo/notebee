import { describe, expect, it } from "vitest";
import { lessonStatus } from "./status";

describe("lessonStatus (S1-AC2 to S1-AC5, S1-AC10)", () => {
  it("shows the last score while the latest run is unfinished", () => {
    expect(lessonStatus({ status: "READY", lastScorePercent: 40, lastSessionFinished: false })).toEqual({
      kind: "score",
      label: "Last score 40%",
    });
    expect(lessonStatus({ status: "READY", lastScorePercent: 0, lastSessionFinished: false })?.label).toBe(
      "Last score 0%",
    );
  });

  it("shows Completed with no score once every question in the latest run is answered", () => {
    expect(lessonStatus({ status: "READY", lastScorePercent: 70, lastSessionFinished: true })).toEqual({
      kind: "done",
      label: "Completed",
    });
  });

  it("shows nothing on a ready lesson never quizzed", () => {
    expect(lessonStatus({ status: "READY" })).toBeUndefined();
  });

  it("shows No quiz yet while the quiz is being made and after it failed", () => {
    const none = { kind: "none", label: "No quiz yet" };
    expect(lessonStatus({ status: "GENERATING_QUIZ" })).toEqual(none);
    expect(lessonStatus({ status: "FAILED" })).toEqual(none);
  });
});

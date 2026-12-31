import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";
import { createDb, KIM } from "../mocks/db";
import { toLesson } from "../mocks/lessonViews";
import type { Lesson } from "../types";
import { queryKeys, refresh } from "./queries";

describe("refresh.sharingChanged", () => {
  const db = createDb();
  const lesson = toLesson(db, db.lessons[0], KIM);
  const key = queryKeys.lesson(lesson.id);

  it("writes the new token into the cached lesson and has the lesson lists loaded again", async () => {
    const qc = new QueryClient();
    qc.setQueryData(key, lesson);
    qc.setQueryData(queryKeys.lessonList({}), []);

    await refresh.sharingChanged(qc, lesson.id, "share_new");
    expect(qc.getQueryData<Lesson>(key)?.shareToken).toBe("share_new");
    expect(qc.getQueryState(queryKeys.lessonList({}))?.isInvalidated).toBe(true);

    await refresh.sharingChanged(qc, lesson.id, undefined);
    expect(qc.getQueryData<Lesson>(key)?.shareToken).toBeUndefined();
  });

  // While a quiz is being made, S3 asks for the lesson every 2 seconds.
  it("is not undone by an older answer for the lesson that arrives afterwards", async () => {
    const qc = new QueryClient();
    qc.setQueryData(key, lesson);
    let answer: (old: Lesson) => void = () => {};
    const older = qc
      .query({ queryKey: key, queryFn: () => new Promise<Lesson>((resolve) => (answer = resolve)) })
      .catch(() => {}); // cancelled

    await refresh.sharingChanged(qc, lesson.id, "share_new");
    answer(lesson);
    await older;
    expect(qc.getQueryData<Lesson>(key)?.shareToken).toBe("share_new");
  });
});

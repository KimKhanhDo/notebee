import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";
import { HTTP_STATUS } from "../constants/http";
import { createDb, KIM } from "../mocks/db";
import { toLesson } from "../mocks/lessonViews";
import type { Lesson } from "../types";
import { ApiError } from "./http";
import { createQueryClient, queryKeys, refresh } from "./queries";

describe("refresh.sharingChanged", () => {
  const db = createDb();
  const lesson = toLesson(db, db.lessons[0], KIM);
  const key = queryKeys.lesson(lesson.id);

  it("writes the new token into the cached lesson and has the lesson lists loaded again", async () => {
    const qc = new QueryClient();
    qc.setQueryData(key, lesson);
    qc.setQueryData(queryKeys.lessonList({}), { lessons: [], total: 0 });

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

describe("refresh.lessonDeleted", () => {
  const db = createDb();
  const lesson = toLesson(db, db.lessons[0], KIM);

  it("removes what could still show the lesson, and marks topics and series as old (S3-AC26)", async () => {
    const qc = new QueryClient();
    const lists = [queryKeys.lessonList({}), queryKeys.lessonList({ q: "garden" })];
    const mayShowIt = [queryKeys.lesson(lesson.id), ...lists, queryKeys.dashboard, queryKeys.reviewWordCounts];
    const inUseByEditMode = [queryKeys.topicList(), queryKeys.seriesList()];
    for (const key of [...mayShowIt, ...inUseByEditMode]) qc.setQueryData(key, []);
    for (const key of lists) qc.setQueryData(key, { lessons: [], total: 0 });
    qc.setQueryData(queryKeys.lesson(lesson.id), lesson);

    let cachedOnLeaving: unknown[] = [];
    await refresh.lessonDeleted(qc, lesson.id, () => {
      cachedOnLeaving = mayShowIt.map((key) => qc.getQueryData(key));
    });
    // In the order of mayShowIt: only the lesson is still there.
    expect(cachedOnLeaving).toEqual([lesson, undefined, undefined, undefined, undefined]);
    for (const key of mayShowIt) expect(qc.getQueryData(key)).toBeUndefined();
    for (const key of inUseByEditMode) {
      expect(qc.getQueryData(key)).toEqual([]);
      expect(qc.getQueryState(key)?.isInvalidated).toBe(true);
    }
  });
});

describe("createQueryClient", () => {
  it("sends a refused request once, and still retries a server error or a lost connection 3 times", async () => {
    const qc = createQueryClient(() => {}, { defaultOptions: { queries: { retryDelay: 0 } } });
    const timesSent = async (error: Error) => {
      const send = vi.fn(() => Promise.reject(error));
      await qc.query({ queryKey: [error.message], queryFn: send }).catch(() => {});
      return send.mock.calls.length;
    };
    expect(await timesSent(new ApiError(HTTP_STATUS.GONE, "No longer shared", "NO_LONGER_SHARED"))).toBe(1);
    expect(await timesSent(new ApiError(HTTP_STATUS.INTERNAL_SERVER_ERROR, "Server is down"))).toBe(4);
    expect(await timesSent(new TypeError("Failed to fetch"))).toBe(4);
  });
});

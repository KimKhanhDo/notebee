import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../../api/client";
import { HTTP_STATUS } from "../../constants/http";
import { startMockServer } from "../../test/server";
import { shareWith } from "../../test/share";
import type { Question, QuizRun } from "../../types";
import { createDb, FRIEND, KIM, type MockDb } from "../db";
import { createHandlers } from ".";

const server = startMockServer("http://localhost");

const DIALOGUE = "les_001";
const READING = "les_002";
const NO_TRANSCRIPT = "les_003";

const NOT_FOUND = { code: "NOT_FOUND", status: HTTP_STATUS.NOT_FOUND };
const NO_LONGER_SHARED = { code: "NO_LONGER_SHARED", status: HTTP_STATUS.GONE };
const QUIZ_BEING_MADE = { code: "QUIZ_BEING_MADE", status: HTTP_STATUS.CONFLICT };

const NEW_WORD = { term: "x", partOfSpeech: "NOUN" as const, meaning: "x", exampleExtra: "x", groupName: "x" };

let db: MockDb;
beforeEach(() => {
  db = createDb();
  server.resetHandlers(...createHandlers(db, "http://localhost", { quizDelayMs: 0 }));
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-10T01:00:00.000Z"));
});
afterEach(() => vi.useRealTimers());

const signInAs = (id: string) => (db.signedInId = id);
const wordOf = (lessonId: string) => db.lessons.find((l) => l.id === lessonId)!.vocab[0].id;
const listedIds = async () => (await api.listLessons()).lessons.map((l) => l.id);
const answer = (run: QuizRun, question: Question, correct = true) =>
  api.createAttempt({ sessionId: run.sessionId, questionId: question.id, userAnswer: "x", correct });

describe("private lessons", () => {
  it("a second learner cannot see, find or change another's private lesson (S3-AC17)", async () => {
    const word = wordOf(DIALOGUE);
    signInAs(FRIEND);
    const before = JSON.stringify(db);
    expect(await api.listLessons()).toEqual({ lessons: [], total: 0 });
    expect(await api.topics()).toEqual([]);
    expect(await api.series()).toEqual([]);
    for (const call of [
      () => api.getLesson(DIALOGUE),
      () => api.startQuiz(DIALOGUE, "MIXED"),
      () => api.updateLesson(DIALOGUE, { title: "Mine now" }),
      () => api.deleteLesson(DIALOGUE),
      () => api.addVocab(DIALOGUE, NEW_WORD),
      () => api.updateVocab(word, { meaning: "x" }),
      () => api.deleteVocab(word),
      () => api.generateQuiz(DIALOGUE),
      () => api.shareLesson(DIALOGUE),
      () => api.stopSharing(DIALOGUE),
    ])
      await expect(call()).rejects.toMatchObject(NOT_FOUND);
    await expect(
      api.startReview({ choice: "PICKED_LESSONS", lessonIds: [DIALOGUE], mode: "MIXED" }),
    ).rejects.toMatchObject({ code: "NO_QUESTIONS", status: HTTP_STATUS.BAD_REQUEST });
    expect(JSON.stringify(db)).toBe(before);
  });
});

describe("sharing by link", () => {
  it("adds the lesson to a friend who opens the link, with the owner's first name and nothing else of theirs (S3-AC20, S3-AC21)", async () => {
    const { shareToken } = await api.shareLesson(DIALOGUE);
    expect(await api.getLesson(DIALOGUE)).toMatchObject({ shareToken, canEdit: true });
    expect((await api.listLessons()).lessons.filter((l) => l.sharingOn).map((l) => l.id)).toEqual([DIALOGUE]);

    signInAs(FRIEND);
    expect(await api.openShareLink(shareToken)).toEqual({ lessonId: DIALOGUE });
    const list = (await api.listLessons()).lessons;
    expect(list.map((l) => l.id)).toEqual([DIALOGUE]);
    expect(list[0]).toMatchObject({ sharedBy: "Kim", sharingOn: false });
    expect(list[0].lastScorePercent).toBeUndefined();
    const lesson = await api.getLesson(DIALOGUE);
    expect(lesson).toMatchObject({ sharedBy: "Kim", canEdit: false });
    for (const hidden of ["shareToken", "ownerId", "openedWith", "deleted"]) expect(lesson).not.toHaveProperty(hidden);
    const seen = JSON.stringify([list, lesson]);
    expect(seen).not.toContain(shareToken);
    expect(seen).not.toMatch(/kim@example\.com|Do Kim/);
  });

  it("stops the link at once when turned off, and makes a new one when turned on again (S3-AC19)", async () => {
    const first = (await api.shareLesson(DIALOGUE)).shareToken;
    expect((await api.shareLesson(DIALOGUE)).shareToken).toBe(first);
    signInAs(FRIEND);
    await api.openShareLink(first);

    signInAs(KIM);
    await api.stopSharing(DIALOGUE);
    await api.stopSharing(DIALOGUE);
    expect((await api.getLesson(DIALOGUE)).shareToken).toBeUndefined();
    signInAs(FRIEND);
    await expect(api.getLesson(DIALOGUE)).rejects.toMatchObject(NO_LONGER_SHARED);
    await expect(api.openShareLink(first)).rejects.toMatchObject(NO_LONGER_SHARED);
    expect(await api.listLessons()).toEqual({ lessons: [], total: 0 });

    signInAs(KIM);
    const second = (await api.shareLesson(DIALOGUE)).shareToken;
    expect(second).not.toBe(first);
    signInAs(FRIEND);
    await expect(api.getLesson(DIALOGUE)).rejects.toMatchObject(NO_LONGER_SHARED);
    await expect(api.openShareLink(first)).rejects.toMatchObject(NO_LONGER_SHARED);
    await api.openShareLink(second);
    expect(await api.getLesson(DIALOGUE)).toMatchObject({ canEdit: false });
  });

  it("answers no longer shared, not 'not found', to a link that does not work; the owner's own link adds nothing", async () => {
    await expect(api.openShareLink("no-such-token")).rejects.toMatchObject(NO_LONGER_SHARED);
    const { shareToken } = await api.shareLesson(DIALOGUE);
    expect(await api.openShareLink(shareToken)).toEqual({ lessonId: DIALOGUE });
    expect((await api.listLessons()).total).toBe(3);
    expect((await api.listLessons({ whose: "SHARED_WITH_ME" })).lessons).toEqual([]);
  });

  it("splits the list into Mine and Shared with me, and names the topics and series the learner can see (S1-AC17)", async () => {
    shareWith(db, FRIEND, DIALOGUE); // topics Family and Society, series Two Cups of Tea
    signInAs(FRIEND);
    const own = await api.createLesson({
      title: "My words",
      level: "EASY",
      topicNames: ["travel", "society"],
      series: "two cups of tea",
      transcriptSource: "NONE",
      terms: ["get by"],
    });
    expect((await api.listLessons({ whose: "MINE" })).lessons.map((l) => l.id)).toEqual([own.id]);
    expect((await api.listLessons({ whose: "SHARED_WITH_ME" })).lessons.map((l) => l.id)).toEqual([DIALOGUE]);
    expect(await listedIds()).toHaveLength(2);

    const lower = (names: string[]) => names.map((n) => n.toLowerCase());
    expect(lower(await api.topics())).toEqual(["family", "society", "travel"]);
    expect(lower(await api.topics("MINE"))).toEqual(["society", "travel"]);
    expect(lower(await api.series())).toEqual(["two cups of tea"]);
  });
});

describe("turning sharing off", () => {
  it("keeps what happened and drops what invites studying again, until a new link brings it back (S5-AC11, S3-AC24)", async () => {
    shareWith(db, FRIEND, DIALOGUE, NO_TRANSCRIPT);
    signInAs(FRIEND);
    // Typed the day before and chosen today, so that one word is learned.
    vi.setSystemTime(new Date("2026-12-09T01:00:00.000Z"));
    const typed = await api.startQuiz(NO_TRANSCRIPT, "FILL_IN");
    await answer(typed, typed.questions[0]);
    vi.setSystemTime(new Date("2026-12-10T01:00:00.000Z"));
    const finished = await api.startQuiz(NO_TRANSCRIPT, "MULTIPLE_CHOICE");
    for (const q of finished.questions) await answer(finished, q);
    const halfway = await api.startQuiz(DIALOGUE, "MULTIPLE_CHOICE");
    await answer(halfway, halfway.questions[0], false);
    const before = await api.dashboard("UTC");
    expect(before).toMatchObject({
      streak: 1,
      studiedLessons: 1,
      mistakeListSize: 1,
      continueLesson: { id: DIALOGUE },
    });
    expect(before.learnedWords).toBeGreaterThan(0);

    signInAs(KIM);
    await api.stopSharing(DIALOGUE);
    await api.stopSharing(NO_TRANSCRIPT);

    signInAs(FRIEND);
    const after = await api.dashboard("UTC");
    expect(after).toMatchObject({
      streak: before.streak,
      studiedLessons: before.studiedLessons,
      learnedWords: before.learnedWords,
      totalAnswers: before.totalAnswers,
      answersPerDay: before.answersPerDay,
      mistakeListSize: 0,
      mistakeWords: [],
    });
    expect(after.continueLesson).toBeUndefined();
    expect(await api.reviewWordCounts()).toEqual({ MY_MISTAKES: 0, EVERYTHING_STUDIED: 0, THIS_WEEK: 0 });

    signInAs(KIM);
    const tokens = [await api.shareLesson(DIALOGUE), await api.shareLesson(NO_TRANSCRIPT)];
    signInAs(FRIEND);
    for (const { shareToken } of tokens) await api.openShareLink(shareToken);
    expect(await api.dashboard("UTC")).toEqual(before);
  });
});

describe("deleting a lesson", () => {
  it("takes it away from the owner and every friend, and its link stops working (S3-AC26)", async () => {
    const word = wordOf(DIALOGUE);
    const { shareToken } = await api.shareLesson(DIALOGUE);
    signInAs(FRIEND);
    await api.openShareLink(shareToken);

    signInAs(KIM);
    await api.deleteLesson(DIALOGUE);
    await api.deleteLesson(NO_TRANSCRIPT); // never opened by the friend
    expect(await listedIds()).toEqual([READING]);
    await expect(api.getLesson(DIALOGUE)).rejects.toMatchObject(NOT_FOUND);
    await expect(api.deleteLesson(DIALOGUE)).rejects.toMatchObject(NOT_FOUND);
    await expect(api.updateVocab(word, { meaning: "x" })).rejects.toMatchObject(NOT_FOUND);
    expect(await api.topics()).toEqual(["Brain", "Science"]);
    expect(await api.series()).toEqual(["Short Reads"]);
    expect(await api.reviewWordCounts()).toEqual({ MY_MISTAKES: 0, EVERYTHING_STUDIED: 0, THIS_WEEK: 0 });
    expect((await api.dashboard("UTC")).continueLesson).toBeUndefined();

    signInAs(FRIEND);
    expect(await api.listLessons()).toEqual({ lessons: [], total: 0 });
    await expect(api.getLesson(DIALOGUE)).rejects.toMatchObject(NO_LONGER_SHARED);
    await expect(api.getLesson(NO_TRANSCRIPT)).rejects.toMatchObject(NOT_FOUND);
    await expect(api.openShareLink(shareToken)).rejects.toMatchObject(NO_LONGER_SHARED);
  });

  it("changes no streak, chart, studied lessons or learned words (S3-AC27)", async () => {
    vi.setSystemTime(new Date("2026-11-22T01:00:00.000Z")); // the day after Kim's finished fixture run
    // A second right answer to a typed word, on another day, so that one word is learned.
    const first = db.attempts.find((a) => a.vocabId === "voc_001_01")!;
    db.attempts.push({ ...first, id: "att_again", answeredAt: "2026-11-22T00:30:00.000Z" });
    const { streak, answersPerDay, totalAnswers, studiedLessons, learnedWords } = await api.dashboard("UTC");
    expect({ streak, studiedLessons, learnedWords }).toEqual({ streak: 1, studiedLessons: 1, learnedWords: 1 });

    await api.deleteLesson(DIALOGUE);
    expect(await api.dashboard("UTC")).toMatchObject({
      streak,
      answersPerDay,
      totalAnswers,
      studiedLessons,
      learnedWords,
      mistakeListSize: 0,
    });
  });

  it("is refused, like any change, while the first questions are made; sharing works (S3-AC28, S3-AC29)", async () => {
    const word = wordOf(DIALOGUE);
    db.lessons.find((l) => l.id === DIALOGUE)!.status = "GENERATING_QUIZ";
    for (const call of [
      () => api.deleteLesson(DIALOGUE),
      () => api.updateLesson(DIALOGUE, { title: "New title" }),
      () => api.addVocab(DIALOGUE, NEW_WORD),
      () => api.updateVocab(word, { meaning: "x" }),
      () => api.deleteVocab(word),
    ])
      await expect(call()).rejects.toMatchObject(QUIZ_BEING_MADE);

    const { shareToken } = await api.shareLesson(DIALOGUE);
    signInAs(FRIEND);
    await api.openShareLink(shareToken);
    expect(await api.getLesson(DIALOGUE)).toMatchObject({ status: "GENERATING_QUIZ" });
  });
});

describe("a quiz or review that is already open", () => {
  it("can be finished after sharing is turned off, but no new one starts (S3-AC30)", async () => {
    shareWith(db, FRIEND, DIALOGUE);
    signInAs(FRIEND);
    const run = await api.startQuiz(DIALOGUE, "MULTIPLE_CHOICE");
    const review = await api.startReview({ choice: "PICKED_LESSONS", lessonIds: [DIALOGUE], mode: "MIXED" });
    signInAs(KIM);
    await api.stopSharing(DIALOGUE);

    signInAs(FRIEND);
    expect(await answer(run, run.questions[0])).toMatchObject({ userId: FRIEND });
    expect(await answer(review, review.questions[0])).toMatchObject({ userId: FRIEND });
    await expect(api.startQuiz(DIALOGUE, "MIXED")).rejects.toMatchObject(NO_LONGER_SHARED);
    await expect(api.resumeQuiz(run.sessionId)).rejects.toMatchObject(NO_LONGER_SHARED);
  });

  it("can be finished after the lesson is deleted, but no new one starts (S3-AC30)", async () => {
    const run = await api.startQuiz(DIALOGUE, "MULTIPLE_CHOICE");
    await api.deleteLesson(DIALOGUE);
    expect(await answer(run, run.questions[0])).toMatchObject({ userId: KIM });
    await expect(api.startQuiz(DIALOGUE, "MIXED")).rejects.toMatchObject(NOT_FOUND);
    await expect(api.resumeQuiz(run.sessionId)).rejects.toMatchObject(NOT_FOUND);
  });
});

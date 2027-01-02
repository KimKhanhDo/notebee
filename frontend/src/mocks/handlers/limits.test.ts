import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../../api/client";
import { HTTP_STATUS } from "../../constants/http";
import { startMockServer } from "../../test/server";
import { addWords } from "../../test/words";
import type { CreateLessonRequest } from "../../types";
import { createDb, KIM, type MockDb } from "../db";
import { createHandlers } from ".";
import type { HandlerOptions } from "./context";

const server = startMockServer("http://localhost");

const DIALOGUE = "les_001"; // no word needs questions
const READING = "les_002"; // FAILED
const NO_TRANSCRIPT = "les_003"; // READY, one word needs questions
const SYDNEY = "Australia/Sydney";
const KEY = "sk-ant-test-key-a1F3";

const WORDS: CreateLessonRequest = {
  title: "My words",
  level: "EASY",
  topicNames: [],
  transcriptSource: "NONE",
  terms: ["get by"],
};
const FROM_PDF: CreateLessonRequest = { title: "My PDF", level: "EASY", topicNames: [], transcriptSource: "PDF" };
const fromLink = (link: string): CreateLessonRequest => ({
  level: "EASY",
  topicNames: [],
  transcriptSource: "LINK",
  link,
});
const pasted = (characters: number): CreateLessonRequest => ({
  title: "My text",
  level: "EASY",
  topicNames: [],
  transcriptSource: "PASTE",
  transcriptText: "word ".repeat(Math.ceil(characters / 5)).slice(0, characters - 1) + "s",
});
const wordList = (count: number) => ({ ...WORDS, terms: Array.from({ length: count }, (_, i) => `word ${i + 1}`) });
const pdfNamed = (name: string, content: BlobPart = "%PDF-1.4") =>
  new File([content], name, { type: "application/pdf" });

const NO_FREE_LESSONS_LEFT = { code: "NO_FREE_LESSONS_LEFT", status: HTTP_STATUS.TOO_MANY_REQUESTS };
const BUDGET_USED_UP = { code: "MONTHLY_BUDGET_USED_UP", status: HTTP_STATUS.TOO_MANY_REQUESTS };
const NO_TRIES_LEFT = { code: "NO_TRIES_LEFT", status: HTTP_STATUS.TOO_MANY_REQUESTS };
const KEY_NOT_WORKING = { code: "AI_KEY_NOT_WORKING", status: HTTP_STATUS.UNPROCESSABLE_ENTITY };
const TEXT_TOO_LONG = { code: "TEXT_TOO_LONG", status: HTTP_STATUS.CONTENT_TOO_LARGE };
const INVALID_REQUEST = { code: "INVALID_REQUEST", status: HTTP_STATUS.BAD_REQUEST };

let db: MockDb;
const use = (options: HandlerOptions = {}) =>
  server.resetHandlers(...createHandlers(db, "http://localhost", { quizDelayMs: 0, ...options }));

beforeEach(() => {
  db = createDb();
  use();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-10T12:30:00.000Z")); // 23:30 on 10 December in Sydney
});
afterEach(() => vi.useRealTimers());

const create = (timeZone?: string) => api.createLesson(WORDS, undefined, undefined, timeZone);
const used = (kind: "LESSON" | "REMAKE" | "LESSON_TRY" | "CREATE_QUIZ", count: number) =>
  Array.from({ length: count }, () => ({ userId: KIM, kind, at: new Date().toISOString() }));

describe("free lessons", () => {
  it("are 2 a day; the 3rd is refused and makes nothing (S2-AC17)", async () => {
    await create();
    expect(await api.aiUsage()).toMatchObject({
      freeLessonsPerDay: 2,
      freeLessonsLeft: 1,
      remakesPerDay: 10,
      remakesLeft: 10,
      monthlyBudgetUsedUp: false,
    });
    await create();
    const lessons = db.lessons.length;
    await expect(create()).rejects.toMatchObject(NO_FREE_LESSONS_LEFT);
    expect(db.lessons).toHaveLength(lessons);
  });

  it("are counted by day on the clock of the time zone in the request", async () => {
    await create(SYDNEY);
    await create(SYDNEY);
    vi.setSystemTime(new Date("2026-12-10T13:30:00.000Z")); // 00:30 on 11 December in Sydney, still the 10th in UTC
    expect((await api.aiUsage(SYDNEY)).freeLessonsLeft).toBe(2);
    expect((await api.aiUsage("UTC")).freeLessonsLeft).toBe(0);
    await expect(create("UTC")).rejects.toMatchObject(NO_FREE_LESSONS_LEFT);
    await expect(create("Mars/Olympus")).rejects.toMatchObject(INVALID_REQUEST);
    await expect(create(SYDNEY)).resolves.toBeDefined();
  });

  it("are not used by a lesson that fails or is cancelled, and are not given back by deleting (S3-AC27)", async () => {
    await expect(api.createLesson(fromLink("https://example.com/unreadable"))).rejects.toMatchObject({
      code: "PAGE_NOT_READABLE",
      status: HTTP_STATUS.UNPROCESSABLE_ENTITY,
    });
    await expect(api.createLesson(FROM_PDF, pdfNamed("unreadable.pdf"))).rejects.toMatchObject({
      code: "PDF_NOT_READABLE",
      status: HTTP_STATUS.UNPROCESSABLE_ENTITY,
    });
    use({ notesDelayMs: 50 });
    const stop = new AbortController();
    const cancelled = api.createLesson(WORDS, undefined, stop.signal);
    setTimeout(() => stop.abort(), 10);
    await expect(cancelled).rejects.toBeInstanceOf(Error);
    await new Promise((r) => setTimeout(r, 100)); // the mock finishes with the request
    expect(db.lessons).toHaveLength(3);
    expect((await api.aiUsage()).freeLessonsLeft).toBe(2);

    const { id } = await create();
    await vi.waitFor(async () => expect((await api.getLesson(id)).status).toBe("READY"));
    await api.deleteLesson(id);
    expect((await api.aiUsage()).freeLessonsLeft).toBe(1);
  });
});

describe("tries at a lesson", () => {
  it("are 10 a day, counting a cancelled lesson but not an unreadable page, apart from the free lessons (S2-AC23)", async () => {
    db.aiUse = used("LESSON_TRY", 8);
    await expect(api.createLesson(fromLink("https://example.com/unreadable"))).rejects.toMatchObject({
      code: "PAGE_NOT_READABLE",
    });
    await expect(api.createLesson(FROM_PDF, pdfNamed("unreadable.pdf"))).rejects.toMatchObject({
      code: "PDF_NOT_READABLE",
    });
    await expect(api.createLesson(pasted(50_001))).rejects.toMatchObject(TEXT_TOO_LONG);
    use({ notesDelayMs: 100 });
    const stop = new AbortController();
    const cancelled = api.createLesson(WORDS, undefined, stop.signal);
    setTimeout(() => stop.abort(), 50);
    await expect(cancelled).rejects.toBeInstanceOf(Error);
    await new Promise((r) => setTimeout(r, 150)); // the mock finishes with the request
    use();

    await create(); // the 10th try
    await expect(create()).rejects.toMatchObject(NO_TRIES_LEFT);
    expect(db.lessons).toHaveLength(4);
    expect((await api.aiUsage()).freeLessonsLeft).toBe(1);
  });
});

describe("Create quiz on a failed lesson", () => {
  it("works 10 times a day, failures too but not the first attempt, apart from the other limits (S3-AC34)", async () => {
    use({ quizFails: true });
    const { id } = await create(); // its first attempt fails
    await vi.waitFor(async () => expect((await api.getLesson(id)).status).toBe("FAILED"));
    db.aiUse.push(...used("CREATE_QUIZ", 8), ...used("LESSON_TRY", 8), ...used("REMAKE", 9));
    await expect(api.generateQuiz(id)).rejects.toMatchObject({ code: "AI_FAILED" }); // the 9th
    use();
    expect((await api.generateQuiz(READING)).lesson.status).toBe("READY"); // the 10th

    await expect(api.generateQuiz(id)).rejects.toMatchObject(NO_TRIES_LEFT);
    expect((await api.getLesson(id)).status).toBe("FAILED");
    expect((await api.aiUsage()).remakesLeft).toBe(1);
    await expect(create()).resolves.toBeDefined(); // the 10th try at a lesson
  });
});

describe("words in one call", () => {
  it("are 50 at most without an own key, in word list order, and all of them with one (S3-AC10)", async () => {
    addWords(db, NO_TRANSCRIPT, 59); // with "put off", 60 words need questions
    const words = db.lessons.find((l) => l.id === NO_TRANSCRIPT)!.vocab;
    const needing = words.slice(3).map((v) => v.id);

    const first = await api.generateQuiz(NO_TRANSCRIPT);
    expect(first.generatedVocabIds).toEqual(needing.slice(0, 50));
    expect(first.lesson.staleVocabIds).toEqual(needing.slice(50));
    expect((await api.generateQuiz(NO_TRANSCRIPT)).generatedVocabIds).toEqual(needing.slice(50));

    await api.saveAiKey(KEY);
    addWords(db, DIALOGUE, 60);
    expect((await api.generateQuiz(DIALOGUE)).generatedVocabIds).toHaveLength(60);
  });
});

describe("new questions after edits", () => {
  const left = async () => (await api.aiUsage()).remakesLeft;

  it("use 1 of the 10 a day, but not when they fail or no word needs them (S3-AC23)", async () => {
    await api.generateQuiz(DIALOGUE);
    expect(await left()).toBe(10);
    use({ quizFails: true });
    await expect(api.generateQuiz(NO_TRANSCRIPT)).rejects.toMatchObject({
      code: "AI_FAILED",
      status: HTTP_STATUS.SERVICE_UNAVAILABLE,
    });
    expect(await left()).toBe(10);
    use();
    await api.generateQuiz(NO_TRANSCRIPT);
    expect(await left()).toBe(9);
  });

  it("are refused at the limit, but Create quiz on a failed lesson is not one of the 10 (S3-AC23)", async () => {
    db.aiUse = used("REMAKE", 10);
    await expect(api.generateQuiz(NO_TRANSCRIPT)).rejects.toMatchObject({
      code: "NO_REMAKES_LEFT",
      status: HTTP_STATUS.TOO_MANY_REQUESTS,
    });
    expect((await api.generateQuiz(READING)).lesson.status).toBe("READY");
    expect(db.aiUse.filter((u) => u.kind === "REMAKE")).toHaveLength(10);
  });
});

describe("the app's monthly budget", () => {
  it("stops lessons and new questions before the daily limit does, but not Create quiz", async () => {
    use({ budgetUsedUp: true });
    expect((await api.aiUsage()).monthlyBudgetUsedUp).toBe(true);
    db.aiUse = [...used("LESSON", 2), ...used("REMAKE", 10)];
    await expect(create()).rejects.toMatchObject(BUDGET_USED_UP);
    await expect(api.generateQuiz(NO_TRANSCRIPT)).rejects.toMatchObject(BUDGET_USED_UP);
    expect((await api.generateQuiz(READING)).lesson.status).toBe("READY");
  });
});

describe("an own AI key", () => {
  it("is kept masked, and lifts the daily limits and the budget and raises the length limits until removed", async () => {
    const saved = await api.saveAiKey(KEY);
    expect(saved).toEqual({ provider: "ANTHROPIC", maskedKey: "sk-ant-...a1F3", works: true });
    expect(JSON.stringify(db)).not.toContain(KEY);
    db.aiUse = [...used("LESSON", 2), ...used("REMAKE", 10), ...used("LESSON_TRY", 10), ...used("CREATE_QUIZ", 10)];
    use({ budgetUsedUp: true });
    await expect(api.createLesson(wordList(51))).resolves.toBeDefined();
    await expect(api.createLesson(pasted(50_001))).resolves.toBeDefined();
    await expect(api.generateQuiz(NO_TRANSCRIPT)).resolves.toBeDefined();
    await expect(api.generateQuiz(READING)).resolves.toBeDefined();
    expect(db.aiUse).toHaveLength(32); // nothing paid by the own key is counted
    expect((await api.aiUsage()).aiKey).toEqual(saved);

    await api.removeAiKey();
    await api.removeAiKey();
    expect((await api.aiUsage()).aiKey).toBeUndefined();
  });

  it("is not saved when refused, and makes nothing once it stops working (S2-AC20)", async () => {
    await expect(api.saveAiKey("not-a-key")).rejects.toMatchObject(KEY_NOT_WORKING);
    expect((await api.aiUsage()).aiKey).toBeUndefined();
    await api.saveAiKey(KEY);
    use({ aiKeyStopped: true });
    await expect(create()).rejects.toMatchObject(KEY_NOT_WORKING);
    await expect(api.generateQuiz(NO_TRANSCRIPT)).rejects.toMatchObject(KEY_NOT_WORKING);
    expect(db.lessons).toHaveLength(3);
    expect(db.aiUse).toEqual([]);
  });

  it("is marked as not working after a refused call, and as working after one that works (S8-AC7)", async () => {
    await api.saveAiKey(KEY);
    use({ aiKeyStopped: true });
    await expect(api.generateQuiz(NO_TRANSCRIPT)).rejects.toMatchObject(KEY_NOT_WORKING);
    expect((await api.aiUsage()).aiKey?.works).toBe(false);

    use();
    await api.generateQuiz(NO_TRANSCRIPT);
    expect((await api.aiUsage()).aiKey?.works).toBe(true);
  });
});

describe("the size of a lesson", () => {
  it("is 50,000 characters of text or 50 words without an own key (S2-AC18)", async () => {
    await expect(api.createLesson(pasted(50_001))).rejects.toMatchObject(TEXT_TOO_LONG);
    await expect(api.createLesson(wordList(51))).rejects.toMatchObject({
      code: "TOO_MANY_WORDS",
      status: HTTP_STATUS.CONTENT_TOO_LARGE,
    });
    await expect(api.createLesson(fromLink("https://example.com/too-long"))).rejects.toMatchObject(TEXT_TOO_LONG);
    await expect(api.createLesson(FROM_PDF, pdfNamed("too-long.pdf"))).rejects.toMatchObject(TEXT_TOO_LONG);
    expect(db.lessons).toHaveLength(3);
    // Both at the limit: the refusals above used no free lesson.
    await expect(api.createLesson(pasted(50_000))).resolves.toBeDefined();
    await expect(api.createLesson(wordList(50))).resolves.toBeDefined();
  });

  it("is 500,000 characters or 500 words with an own key, and no more (S2-AC18)", async () => {
    await api.saveAiKey(KEY);
    await expect(api.createLesson(pasted(500_001))).rejects.toMatchObject(TEXT_TOO_LONG);
    await expect(api.createLesson(wordList(501))).rejects.toMatchObject({ code: "TOO_MANY_WORDS" });
    const longLink = fromLink("https://example.com/too-long-for-a-key");
    await expect(api.createLesson(longLink)).rejects.toMatchObject(TEXT_TOO_LONG);
    await expect(api.createLesson(FROM_PDF, pdfNamed("too-long-for-a-key.pdf"))).rejects.toMatchObject(TEXT_TOO_LONG);
    expect(db.lessons).toHaveLength(3);
    await expect(api.createLesson(pasted(500_000))).resolves.toBeDefined();
    await expect(api.createLesson(wordList(500))).resolves.toBeDefined();
    await expect(api.createLesson(fromLink("https://example.com/too-long"))).resolves.toBeDefined();
  });

  it("refuses a text over its limit in a new lesson, a change and a word (S2-AC24)", async () => {
    const refused = { code: "INVALID_REQUEST", status: HTTP_STATUS.BAD_REQUEST };
    await expect(api.createLesson({ ...WORDS, title: "a".repeat(201) })).rejects.toMatchObject(refused);
    await expect(api.createLesson({ ...WORDS, terms: ["a".repeat(101)] })).rejects.toMatchObject(refused);
    expect(db.lessons).toHaveLength(3);

    const point = { structure: "used to + verb", usage: "a past habit", example: "I used to swim." };
    await expect(api.updateLesson(DIALOGUE, { tips: ["a".repeat(501)] })).rejects.toMatchObject(refused);
    await expect(api.updateLesson(DIALOGUE, { tips: Array<string>(51).fill("Tip") })).rejects.toMatchObject(refused);
    await expect(
      api.updateLesson(DIALOGUE, { grammar: Array.from({ length: 51 }, () => point) }),
    ).rejects.toMatchObject(refused);
    await expect(api.updateVocab("voc_001_01", { meaning: "a".repeat(501) })).rejects.toMatchObject(refused);
    const word = { partOfSpeech: "NOUN", meaning: "nghĩa", exampleExtra: "An example.", groupName: "Group" } as const;
    await expect(api.addVocab(DIALOGUE, { ...word, term: "a".repeat(101) })).rejects.toMatchObject(refused);

    // At the limits.
    await expect(api.updateLesson(DIALOGUE, { tips: Array<string>(50).fill("a".repeat(500)) })).resolves.toBeDefined();
    await expect(api.updateVocab("voc_001_01", { term: "a".repeat(100) })).resolves.toBeDefined();
  });

  it("is 10 MB for a PDF, with or without an own key (S2-AC19)", async () => {
    const big = pdfNamed("big.pdf", new Uint8Array(11 * 1024 * 1024));
    const refused = { code: "FILE_TOO_LARGE", status: HTTP_STATUS.CONTENT_TOO_LARGE };
    await expect(api.createLesson(FROM_PDF, big)).rejects.toMatchObject(refused);
    await api.saveAiKey(KEY);
    await expect(api.createLesson(FROM_PDF, big)).rejects.toMatchObject(refused);
    expect(db.lessons).toHaveLength(3);
  });
});

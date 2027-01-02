import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api, type LessonFilters } from "../api/client";
import { GOOGLE_CODE } from "../api/googleCode";
import { ApiError } from "../api/http";
import { HTTP_STATUS } from "../constants/http";
import type { CreateLessonRequest, QuestionType, QuizMode, QuizRun } from "../types";
import { createDb, FRIEND, KIM, NEWCOMER, type MockDb } from "./db";
import { fixtures } from "./fixtures";
import { startMockServer } from "../test/server";
import { shareWith } from "../test/share";
import { createHandlers } from "./handlers";

const server = startMockServer("http://localhost");
beforeEach(() => server.resetHandlers(...createHandlers(createDb(), "http://localhost")));

const DIALOGUE = "les_001"; // READY, with attempts
const READING = "les_002"; // FAILED, no questions
const NO_TRANSCRIPT = "les_003"; // READY, some stale questions

const draw = async (lessonId: string, mode: QuizMode) => (await api.startQuiz(lessonId, mode)).questions;
const listed = async (filters?: LessonFilters) => (await api.listLessons(filters)).lessons;

describe("GET /api/lessons", () => {
  it("lists all mock lessons, newest first", async () => {
    const lessons = await listed();
    expect(lessons.map((l) => l.id).sort()).toEqual([DIALOGUE, READING, NO_TRANSCRIPT]);
    const dates = lessons.map((l) => l.createdAt);
    expect(dates).toEqual([...dates].sort().reverse());
  });

  it("gives one page, newest first, with the total of the search and filters, and every lesson without one", async () => {
    const db = createDb();
    const base = db.lessons.find((l) => l.id === DIALOGUE)!;
    // 20 lessons: the three fixtures are the newest, then "Extra lesson 17" down to 1.
    for (let i = 1; i <= 17; i++) {
      const createdAt = `2026-10-${String(i).padStart(2, "0")}T09:00:00+11:00`;
      db.lessons.push({ ...base, id: `les_x${i}`, title: `Extra lesson ${i}`, createdAt });
    }
    server.resetHandlers(...createHandlers(db, "http://localhost"));

    const all = await api.listLessons();
    expect(all.total).toBe(20);
    expect(all.lessons).toHaveLength(20);
    const second = await api.listLessons({}, { page: 2, pageSize: 8 });
    expect(second.total).toBe(20);
    expect(second.lessons.map((l) => l.title)).toEqual(Array.from({ length: 8 }, (_, i) => `Extra lesson ${12 - i}`));
    const last = await api.listLessons({ q: "extra" }, { page: 3, pageSize: 8 });
    expect(last.total).toBe(17);
    expect(last.lessons.map((l) => l.title)).toEqual(["Extra lesson 1"]);
    expect(await api.listLessons({ q: "extra" }, { page: 4, pageSize: 8 })).toEqual({ lessons: [], total: 17 });
  });

  it("refuses a page without a size, a size without a page, and what is not a whole number from 1", async () => {
    for (const pages of [
      { page: 1 },
      { pageSize: 8 },
      { page: 0, pageSize: 8 },
      { page: 1, pageSize: 0 },
      { page: 1.5, pageSize: 8 },
      { page: "two" as never, pageSize: 8 },
    ])
      await expect(api.listLessons({}, pages)).rejects.toMatchObject({
        code: "INVALID_REQUEST",
        status: HTTP_STATUS.BAD_REQUEST,
      });
  });

  it("computes vocab count, last score and words needing questions", async () => {
    const byId = Object.fromEntries((await listed()).map((l) => [l.id, l]));
    expect(byId[DIALOGUE].vocabCount).toBe(10);
    expect(byId[DIALOGUE].lastScorePercent).toEqual(expect.any(Number));
    expect(byId[READING].lastScorePercent).toBeUndefined();
    expect(byId[READING].staleVocabCount).toBe(17); // no questions yet
    expect(byId[NO_TRANSCRIPT].staleVocabCount).toBeGreaterThan(0);
  });

  it("searches the title only (not topics or vocabulary), and filters", async () => {
    expect((await listed({ q: "faces" })).map((l) => l.id)).toEqual([READING]);
    expect(await listed({ q: "society" })).toEqual([]); // a topic of les_001
    expect((await listed({ topic: "daily life" })).map((l) => l.id)).toEqual([NO_TRANSCRIPT]);
    expect((await listed({ series: "Two Cups of Tea" })).map((l) => l.id)).toEqual([DIALOGUE]);
    expect(await listed({ q: "put off" })).toEqual([]); // a word in les_003
  });
});

describe("quiz", () => {
  it("a type answered wrong last time comes back in the next run", async () => {
    // The fixture run answered q_001_03_mf (MCQ_FILL for word 3) wrong.
    for (let i = 0; i < 5; i++)
      expect((await draw(DIALOGUE, "MULTIPLE_CHOICE")).map((q) => q.id)).toContain("q_001_03_mf");
  });

  it("refuses to start a run on a lesson with no questions", async () => {
    await expect(draw(READING, "MULTIPLE_CHOICE")).rejects.toMatchObject({
      code: "NO_QUESTIONS",
      status: HTTP_STATUS.BAD_REQUEST,
    });
  });

  it("rejects an unknown mode", async () => {
    await expect(draw(DIALOGUE, "X" as never)).rejects.toMatchObject({ status: HTTP_STATUS.BAD_REQUEST });
  });

  it("editing a word hides its questions until generate runs", async () => {
    const word = (await api.getLesson(DIALOGUE)).vocab[0];
    await api.updateVocab(word.id, { meaning: "nghĩa mới" });

    const during = await draw(DIALOGUE, "MULTIPLE_CHOICE");
    expect(during.some((q) => q.vocabId === word.id)).toBe(false);
    const summary = (await listed()).find((l) => l.id === DIALOGUE)!;
    expect(summary.staleVocabCount).toBe(1);

    const res = await api.generateQuiz(DIALOGUE);
    expect(res.generatedVocabIds).toEqual([word.id]);
    const after = await draw(DIALOGUE, "MULTIPLE_CHOICE");
    expect(after.filter((q) => q.vocabId === word.id)).toHaveLength(3);
  });

  it("a failed lesson is GENERATING_QUIZ while its first quiz is made again, then READY", async () => {
    const pending = api.generateQuiz(READING);
    await new Promise((r) => setTimeout(r, 50));
    expect((await api.getLesson(READING)).status).toBe("GENERATING_QUIZ");
    await pending;
    expect((await api.getLesson(READING)).status).toBe("READY");
  });

  it("a ready lesson stays READY while questions are made for changed words", async () => {
    const word = (await api.getLesson(DIALOGUE)).vocab[0];
    await api.updateVocab(word.id, { meaning: "nghĩa mới" });
    const pending = api.generateQuiz(DIALOGUE);
    await new Promise((r) => setTimeout(r, 50));
    expect((await api.getLesson(DIALOGUE)).status).toBe("READY");
    await pending;
  });

  it("generate on a failed lesson makes it READY with questions for every word", async () => {
    const res = await api.generateQuiz(READING);
    expect(res.lesson.status).toBe("READY");
    expect(res.generatedVocabIds).toHaveLength(17);
    const qs = await draw(READING, "MULTIPLE_CHOICE");
    expect(qs).toHaveLength(30);
    expect(new Set(qs.map((q) => q.vocabId)).size).toBe(17);
    for (const q of qs) if (q.options) expect(q.options).toContain(q.answer);
  });

  it("the fixture run is fully answered, so the lesson is finished", async () => {
    const summary = (await listed()).find((l) => l.id === DIALOGUE)!;
    expect(summary.lastSessionFinished).toBe(true);
    const reading = (await listed()).find((l) => l.id === READING)!;
    expect(reading.lastSessionFinished).toBeUndefined();
  });

  it("an answer in a new run updates the last score and marks the run unfinished", async () => {
    const run = await api.startQuiz(DIALOGUE, "MULTIPLE_CHOICE");
    const [q] = run.questions;
    await api.createAttempt({ sessionId: run.sessionId, questionId: q.id, userAnswer: "x", correct: false });
    const summary = (await listed()).find((l) => l.id === DIALOGUE)!;
    expect(summary.lastScorePercent).toBe(0);
    expect(summary.lastSessionFinished).toBe(false);
  });

  it("answering every question of a run marks it finished", async () => {
    const run = await api.startQuiz(DIALOGUE, "MULTIPLE_CHOICE");
    for (const q of run.questions)
      await api.createAttempt({ sessionId: run.sessionId, questionId: q.id, userAnswer: q.answer, correct: true });
    const summary = (await listed()).find((l) => l.id === DIALOGUE)!;
    expect(summary.lastSessionFinished).toBe(true);
    expect(summary.lastScorePercent).toBe(100);
  });

  it("rejects an answer for an unknown run", async () => {
    const [q] = await draw(DIALOGUE, "MULTIPLE_CHOICE");
    await expect(
      api.createAttempt({ sessionId: "ses_unknown", questionId: q.id, userAnswer: "x", correct: false }),
    ).rejects.toMatchObject({ status: HTTP_STATUS.NOT_FOUND });
  });
});

describe("notes and quiz in one step", () => {
  const words: CreateLessonRequest = {
    title: "My words",
    level: "EASY",
    topicNames: [],
    transcriptSource: "NONE",
    terms: ["get by", "run out of"],
  };
  const statusOf = async (id: string) => (await api.getLesson(id)).status;

  it("makes the questions straight after the notes: GENERATING_QUIZ, then READY", async () => {
    const lesson = await api.createLesson(words);
    expect(lesson.status).toBe("GENERATING_QUIZ");
    await vi.waitFor(async () => expect(await statusOf(lesson.id)).toBe("READY"), { timeout: 3000 });
    expect((await api.getLesson(lesson.id)).staleVocabIds).toEqual([]);
    const qs = await draw(lesson.id, "MULTIPLE_CHOICE");
    expect(new Set(qs.map((q) => q.vocabId))).toEqual(new Set(lesson.vocab.map((v) => v.id)));
  });

  it("ends FAILED with the notes kept when question making fails", async () => {
    server.resetHandlers(...createHandlers(createDb(), "http://localhost", { quizFails: true }));
    const lesson = await api.createLesson(words);
    expect(lesson.status).toBe("GENERATING_QUIZ");
    await vi.waitFor(async () => expect(await statusOf(lesson.id)).toBe("FAILED"), { timeout: 3000 });
    expect((await api.getLesson(lesson.id)).vocab.map((v) => v.term)).toEqual(["get by", "run out of"]);
    await expect(api.startQuiz(lesson.id, "MIXED")).rejects.toMatchObject({ status: HTTP_STATUS.BAD_REQUEST });
  });

  it("Create quiz after FAILED fails again while question making is told to fail, and the lesson stays FAILED", async () => {
    server.resetHandlers(...createHandlers(createDb(), "http://localhost", { quizFails: true }));
    await expect(api.generateQuiz(READING)).rejects.toBeInstanceOf(ApiError);
    expect(await statusOf(READING)).toBe("FAILED");
  });

  it("refuses to start making questions again while they are being made", async () => {
    const lesson = await api.createLesson(words);
    await expect(api.generateQuiz(lesson.id)).rejects.toMatchObject({
      code: "QUIZ_BEING_MADE",
      status: HTTP_STATUS.CONFLICT,
    });
    await vi.waitFor(async () => expect(await statusOf(lesson.id)).toBe("READY"), { timeout: 3000 });
  });
});

describe("lessons and words", () => {
  it("creates a lesson without transcript from a word list, reusing topics", async () => {
    const lesson = await api.createLesson({
      title: "  My words ",
      level: "EASY",
      topicNames: ["daily LIFE", "Travel", "travel"],
      transcriptSource: "NONE",
      terms: ["get by", " ", "run out of"],
    });
    expect(lesson.status).toBe("GENERATING_QUIZ");
    expect(lesson.title).toBe("My words");
    expect(lesson.vocab.map((v) => v.term)).toEqual(["get by", "run out of"]);
    expect(lesson.topics.map((t) => t.name)).toEqual(["Daily life", "Travel"]);
    expect(lesson.topics[0].id).toBe("top_daily");
    expect((await listed()).map((l) => l.id)).toContain(lesson.id);
  });

  it("makes simple notes from a pasted transcript (mock AI call 1)", async () => {
    const text =
      "Grandparents and teenagers rarely spend time together.\n\nA new project encourages friendships between generations, and volunteers organise weekly meetings.";
    const lesson = await api.createLesson({
      title: "Old and young",
      level: "MEDIUM",
      topicNames: [],
      transcriptSource: "PASTE",
      transcriptText: text,
    });
    expect(lesson.status).toBe("GENERATING_QUIZ");
    expect(lesson.transcriptSource).toBe("PASTE");
    expect(lesson.transcript.map((s) => s.text)).toEqual([
      "Grandparents and teenagers rarely spend time together.",
      "A new project encourages friendships between generations, and volunteers organise weekly meetings.",
    ]);
    expect(lesson.description).toBe("Grandparents and teenagers rarely spend time together.");
    expect(lesson.vocab.length).toBeGreaterThan(0);
    expect(lesson.vocab.length).toBeLessThanOrEqual(6);
    for (const v of lesson.vocab) {
      expect(text.toLowerCase()).toContain(v.term.toLowerCase());
      expect(v.exampleFromLesson?.toLowerCase()).toContain(v.term.toLowerCase());
      expect(lesson.summary?.toLowerCase()).toContain(v.term.toLowerCase());
    }
    expect(lesson.summary).not.toContain("**");
    expect(lesson.tips.length).toBeGreaterThan(0);
  });

  it("keeps the learner's description over the made-up one", async () => {
    const lesson = await api.createLesson({
      title: "T",
      description: "My own sentence.",
      level: "EASY",
      topicNames: [],
      transcriptSource: "PASTE",
      transcriptText: "Something happened yesterday.",
    });
    expect(lesson.description).toBe("My own sentence.");
  });

  it("cuts a long first sentence at a word boundary to make the description", async () => {
    const first = "Scientists ".repeat(14) + "have found that people everywhere see faces in clouds, cars and coffee.";
    const lesson = await api.createLesson({
      title: "T",
      level: "EASY",
      topicNames: [],
      transcriptSource: "PASTE",
      transcriptText: first,
    });
    const description = lesson.description!;
    expect(description.length).toBeLessThanOrEqual(150);
    expect(description.endsWith("...")).toBe(true);
    expect(first).toContain(description.slice(0, -3) + " ");
  });

  it("answers a PDF upload with the notes of the faces lesson, under the learner's info", async () => {
    const faces = await api.getLesson(READING);
    const pdf = new File(["%PDF-1.4"], "any.pdf", { type: "application/pdf" });
    const lesson = await api.createLesson(
      { title: "My PDF lesson", level: "HARD", topicNames: ["Health"], transcriptSource: "PDF" },
      pdf,
    );
    expect(lesson).toMatchObject({
      title: "My PDF lesson",
      level: "HARD",
      status: "GENERATING_QUIZ",
      transcriptSource: "PDF",
    });
    expect(lesson.topics.map((t) => t.name)).toEqual(["Health"]);
    expect(lesson.series).toBeUndefined();
    expect(lesson.transcript).toEqual(faces.transcript);
    expect(lesson.summary).toBe(faces.summary);
    expect(lesson.grammar).toEqual(faces.grammar);
    expect(lesson.vocab.map((v) => v.term)).toEqual(faces.vocab.map((v) => v.term));
    expect(lesson.vocab.some((v) => faces.vocab.some((f) => f.id === v.id))).toBe(false);
  });

  it("rejects more than 5 topics", async () => {
    const err = await api
      .createLesson({ title: "T", level: "EASY", topicNames: ["a", "b", "c", "d", "e", "f"], transcriptSource: "NONE" })
      .catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ code: "INVALID_REQUEST", status: HTTP_STATUS.BAD_REQUEST });
  });

  it("adding a word leaves it out of the quiz until generated", async () => {
    const word = await api.addVocab(DIALOGUE, {
      term: "bridge the gap",
      partOfSpeech: "IDIOM",
      meaning: "thu hẹp khoảng cách",
      exampleExtra: "Music can bridge the gap between generations.",
      groupName: "Extra",
    });
    expect(word.fromSource).toBe(false);
    expect((await draw(DIALOGUE, "MULTIPLE_CHOICE")).some((q) => q.vocabId === word.id)).toBe(false);
    await api.generateQuiz(DIALOGUE);
    expect((await draw(DIALOGUE, "MULTIPLE_CHOICE")).some((q) => q.vocabId === word.id)).toBe(true);
  });

  it("deleting a word removes it and its questions", async () => {
    const word = (await api.getLesson(DIALOGUE)).vocab[0];
    await api.deleteVocab(word.id);
    expect((await api.getLesson(DIALOGUE)).vocab.some((v) => v.id === word.id)).toBe(false);
    expect((await draw(DIALOGUE, "FILL_IN")).some((q) => q.vocabId === word.id)).toBe(false);
    await expect(api.deleteVocab(word.id)).rejects.toMatchObject({ status: HTTP_STATUS.NOT_FOUND });
  });

  it("gives topics and series as names in alphabetical order", async () => {
    expect(await api.topics()).toEqual(["Brain", "Daily life", "Family", "Science", "Society"]);
    expect(await api.series()).toEqual(["Short Reads", "Two Cups of Tea"]);
  });

  it("a lesson lists the words whose questions are stale or missing", async () => {
    expect((await api.getLesson(DIALOGUE)).staleVocabIds).toEqual([]);
    expect((await api.getLesson(NO_TRANSCRIPT)).staleVocabIds).toEqual(["voc_003_04"]); // "put off" was edited
    expect((await api.getLesson(READING)).staleVocabIds).toHaveLength(17); // no questions yet
  });

  it("PATCH changes only what is sent, and empty values clear optional fields", async () => {
    const lesson = await api.updateLesson(DIALOGUE, {
      title: "New title",
      series: "",
      media: null,
      topicNames: ["Family"],
    });
    expect(lesson).toMatchObject({ title: "New title", level: "MEDIUM", description: expect.any(String) });
    expect(lesson.series).toBeUndefined();
    expect(lesson.media).toBeUndefined();
    expect(lesson.topics.map((t) => t.name)).toEqual(["Family"]);
    await expect(api.updateLesson(DIALOGUE, { title: " " })).rejects.toMatchObject({ status: HTTP_STATUS.BAD_REQUEST });
  });

  it("PATCH replaces grammar and tips, clears an empty summary, and leaves the questions alone", async () => {
    const grammar = [{ structure: "used to + verb", usage: "thói quen trong quá khứ", example: "I used to play." }];
    const lesson = await api.updateLesson(DIALOGUE, { summary: "", grammar, tips: ["Một mẹo."] });
    expect(lesson.summary).toBeUndefined();
    expect(lesson.grammar).toEqual(grammar);
    expect(lesson.tips).toEqual(["Một mẹo."]);
    expect(lesson.staleVocabIds).toEqual([]);
  });

  it("returns 404 for an unknown lesson", async () => {
    await expect(api.getLesson("nope")).rejects.toMatchObject({ status: HTTP_STATUS.NOT_FOUND });
  });
});

describe("answers record their word and question type", () => {
  let db: ReturnType<typeof createDb>;
  beforeEach(() => {
    db = createDb();
    db.attempts = []; // only this test's answers count
    server.resetHandlers(...createHandlers(db, "http://localhost", { quizDelayMs: 0 }));
  });

  it("a stored answer carries the word id and question type of its question", async () => {
    const run = await api.startQuiz(DIALOGUE, "MULTIPLE_CHOICE");
    const [q] = run.questions;
    const stored = await api.createAttempt({
      sessionId: run.sessionId,
      questionId: q.id,
      userAnswer: "x",
      correct: false,
    });
    expect(stored).toMatchObject({ questionId: q.id, vocabId: q.vocabId, questionType: q.type });
    expect(db.attempts.at(-1)).toMatchObject({ vocabId: q.vocabId, questionType: q.type });
  });

  it("an earlier wrong answer still puts its type first after the word is edited and its questions made again", async () => {
    const run = await api.startQuiz(DIALOGUE, "MULTIPLE_CHOICE");
    const [q] = run.questions;
    await api.createAttempt({ sessionId: run.sessionId, questionId: q.id, userAnswer: "x", correct: false });

    await api.updateVocab(q.vocabId, { meaning: "nghĩa mới" });
    await api.generateQuiz(DIALOGUE);
    expect(db.questions.some((x) => x.id === q.id)).toBe(false);

    // 3 of 6 choice types are taken per word: only the wrong answer makes this type certain every time.
    for (let i = 0; i < 10; i++) {
      const next = await draw(DIALOGUE, "MULTIPLE_CHOICE");
      expect(next.filter((x) => x.vocabId === q.vocabId).map((x) => x.type)).toContain(q.type);
    }
  });

  it("deleting a word keeps its answers as history, and they no longer appear in any quiz", async () => {
    const run = await api.startQuiz(DIALOGUE, "MULTIPLE_CHOICE");
    const [q] = run.questions;
    await api.createAttempt({ sessionId: run.sessionId, questionId: q.id, userAnswer: "x", correct: false });

    await api.deleteVocab(q.vocabId);
    expect(db.attempts.filter((a) => a.vocabId === q.vocabId)).toHaveLength(1);
    for (const mode of ["MULTIPLE_CHOICE", "FILL_IN", "MIXED"] as const)
      expect((await draw(DIALOGUE, mode)).some((x) => x.vocabId === q.vocabId)).toBe(false);
  });
});

describe("a lesson from its link", () => {
  const LINK = "https://www.bbc.co.uk/learningenglish/english/features/the-reading-room/ep-250101";
  const fromLink = (extra: Partial<CreateLessonRequest> = {}): CreateLessonRequest => ({
    level: "EASY",
    topicNames: [],
    transcriptSource: "LINK",
    link: LINK,
    ...extra,
  });

  it("fills in every empty lesson info field from the page; the level stays as sent and the source is the link", async () => {
    const faces = await api.getLesson(READING);
    const lesson = await api.createLesson(fromLink());
    expect(lesson).toMatchObject({
      title: faces.title,
      description: faces.description,
      series: faces.series,
      media: faces.media,
      source: LINK,
      level: "EASY",
      transcriptSource: "LINK",
      status: "GENERATING_QUIZ",
    });
    expect(lesson.vocab.map((v) => v.term)).toEqual(faces.vocab.map((v) => v.term));
  });

  it("keeps the page it was made from as its link, whatever a later change sends", async () => {
    server.resetHandlers(...createHandlers(createDb(), "http://localhost", { quizDelayMs: 0 }));
    const lesson = await api.createLesson(fromLink({ source: "BBC Learning English" }));
    expect(lesson.link).toBe(LINK);
    await vi.waitFor(async () => expect((await api.getLesson(lesson.id)).status).toBe("READY"));

    const changes = { source: "", link: "https://example.com/other", shareToken: "mine", ownerId: FRIEND };
    const after = await api.updateLesson(lesson.id, changes);
    expect(after).toMatchObject({ link: LINK, canEdit: true });
    expect(after.source).toBeUndefined();
    expect(after.shareToken).toBeUndefined();
    expect((await api.getLesson(DIALOGUE)).link).toBeUndefined();
  });

  it("keeps everything the owner typed", async () => {
    const lesson = await api.createLesson(
      fromLink({
        title: "My title",
        description: "My sentence.",
        series: "My series",
        source: "BBC Learning English",
        media: { type: "AUDIO", url: "https://a.test/mine.mp3" },
        topicNames: ["Travel"],
      }),
    );
    expect(lesson).toMatchObject({
      title: "My title",
      description: "My sentence.",
      series: "My series",
      source: "BBC Learning English",
      media: { type: "AUDIO", url: "https://a.test/mine.mp3" },
    });
    expect(lesson.topics.map((t) => t.name)).toEqual(["Travel"]);
  });

  it("suggests topics only from the owner's existing topics", async () => {
    const lesson = await api.createLesson(fromLink());
    expect(lesson.topics.map((t) => t.id)).toEqual(["top_science", "top_brain"]); // "Psychology" fits too but does not exist
    expect(await api.topics()).not.toContain("Psychology");

    // An owner with none of the page's topics.
    server.resetHandlers(
      ...createHandlers(createDb(fixtures.filter((f) => f.lesson.id === NO_TRANSCRIPT)), "http://localhost"),
    );
    expect((await api.createLesson(fromLink())).topics).toEqual([]);
  });

  it("answers an error for a page that cannot be read, and creates no lesson", async () => {
    server.resetHandlers(...createHandlers(createDb(), "http://localhost", { linkFails: true }));
    const before = (await listed()).length;
    await expect(api.createLesson(fromLink())).rejects.toMatchObject({
      code: "PAGE_NOT_READABLE",
      status: HTTP_STATUS.UNPROCESSABLE_ENTITY,
    });
    expect((await listed()).length).toBe(before);
  });

  it('cannot read a link with "unreadable" in it, so the case can be tried in the browser', async () => {
    const before = (await listed()).length;
    await expect(api.createLesson(fromLink({ link: "https://example.com/unreadable" }))).rejects.toMatchObject({
      status: HTTP_STATUS.UNPROCESSABLE_ENTITY,
    });
    expect((await listed()).length).toBe(before);
  });

  it("accepts a link without a title, but refuses paste, PDF and word list without one", async () => {
    await expect(api.createLesson(fromLink({ title: undefined }))).resolves.toMatchObject({
      title: expect.any(String),
    });
    const pdf = new File(["%PDF-1.4"], "any.pdf", { type: "application/pdf" });
    const base = { level: "EASY" as const, topicNames: [] };
    await expect(
      api.createLesson({ ...base, transcriptSource: "PASTE", transcriptText: "Some text." }),
    ).rejects.toMatchObject({ status: HTTP_STATUS.BAD_REQUEST });
    await expect(api.createLesson({ ...base, transcriptSource: "PDF" }, pdf)).rejects.toMatchObject({
      status: HTTP_STATUS.BAD_REQUEST,
    });
    await expect(api.createLesson({ ...base, transcriptSource: "NONE", terms: ["get by"] })).rejects.toMatchObject({
      status: HTTP_STATUS.BAD_REQUEST,
    });
  });

  it("refuses a link request without a link", async () => {
    await expect(api.createLesson(fromLink({ link: " " }))).rejects.toMatchObject({ status: HTTP_STATUS.BAD_REQUEST });
  });
});

describe("who is signed in", () => {
  let db: MockDb;
  beforeEach(() => {
    db = createDb();
    server.resetHandlers(...createHandlers(db, "http://localhost", { quizDelayMs: 0 }));
  });

  it("answers with the person's name, first name and email", async () => {
    expect(await api.me()).toEqual({ id: KIM, name: "Do Kim", firstName: "Kim", email: "kim@example.com" });
    db.signedInId = FRIEND;
    expect(await api.me()).toEqual({ id: FRIEND, name: "Tran Minh", firstName: "Minh", email: "minh@example.com" });
  });
});

describe("signing in and out (mock Google)", () => {
  let db: MockDb;
  const signedOut = (googleAccount?: string) => {
    db = createDb();
    db.signedInId = undefined;
    server.resetHandlers(...createHandlers(db, "http://localhost", { googleAccount }));
  };

  it("asks to sign in first (401) on every endpoint but signing in", async () => {
    signedOut();
    await expect(api.me()).rejects.toMatchObject({ code: "NOT_SIGNED_IN", status: HTTP_STATUS.UNAUTHORIZED });
    await expect(api.listLessons()).rejects.toMatchObject({ status: HTTP_STATUS.UNAUTHORIZED });
    await expect(api.dashboard("UTC")).rejects.toMatchObject({ status: HTTP_STATUS.UNAUTHORIZED });
  });

  it("signs in the account Google gives, as that person", async () => {
    signedOut(FRIEND);
    expect(await api.signIn(GOOGLE_CODE)).toMatchObject({ id: FRIEND });
    expect(db.signedInId).toBe(FRIEND);
    expect(await api.me()).toMatchObject({ id: FRIEND });
  });

  it("signs Kim in by default", async () => {
    signedOut();
    expect(await api.signIn(GOOGLE_CODE)).toMatchObject({ id: KIM });
  });

  it("makes the account on a Google account's first sign-in, and only then (S7-AC2)", async () => {
    signedOut(NEWCOMER);
    const person = { id: NEWCOMER, name: "Le An", firstName: "An", email: "an@example.com" };
    expect(await api.signIn(GOOGLE_CODE)).toEqual(person);
    expect(await api.me()).toEqual(person);
    expect(await listed()).toEqual([]);
    expect((await api.dashboard("UTC")).totalAnswers).toBe(0);
    await api.signOut();
    await api.signIn(GOOGLE_CODE);
    expect(db.people.filter((p) => p.id === NEWCOMER)).toHaveLength(1);
  });

  it("refuses an account Google does not know, which stays signed out", async () => {
    signedOut("user_unknown");
    await expect(api.signIn(GOOGLE_CODE)).rejects.toMatchObject({
      code: "GOOGLE_SIGN_IN_FAILED",
      status: HTTP_STATUS.UNAUTHORIZED,
    });
    expect(db.signedInId).toBeUndefined();
  });

  it("signing out ends the session", async () => {
    signedOut();
    await api.signIn(GOOGLE_CODE);
    await api.signOut();
    expect(db.signedInId).toBeUndefined();
    await expect(api.me()).rejects.toMatchObject({ status: HTTP_STATUS.UNAUTHORIZED });
  });
});

describe("only the lesson owner changes a lesson", () => {
  let db: MockDb;
  beforeEach(() => {
    db = createDb();
    server.resetHandlers(...createHandlers(db, "http://localhost", { quizDelayMs: 0 }));
  });
  const words: CreateLessonRequest = {
    title: "My words",
    level: "EASY",
    topicNames: [],
    transcriptSource: "NONE",
    terms: ["get by"],
  };

  it("canEdit is true for the lesson owner", async () => {
    expect((await api.getLesson(DIALOGUE)).canEdit).toBe(true);
    expect((await api.createLesson(words)).canEdit).toBe(true);
    expect((await api.updateLesson(DIALOGUE, { title: "New title" })).canEdit).toBe(true);
  });

  it("canEdit is false for a friend", async () => {
    shareWith(db, FRIEND, DIALOGUE, READING);
    db.signedInId = FRIEND;
    expect((await api.getLesson(DIALOGUE)).canEdit).toBe(false);
    expect((await api.getLesson(READING)).canEdit).toBe(false);
  });

  it("refuses every change from a friend, and changes nothing", async () => {
    shareWith(db, FRIEND, DIALOGUE, READING);
    db.signedInId = FRIEND;
    const before = JSON.stringify(db);
    const word = db.lessons.find((l) => l.id === DIALOGUE)!.vocab[0];
    const input = { term: "x", partOfSpeech: "NOUN" as const, meaning: "x", exampleExtra: "x", groupName: "x" };
    for (const call of [
      () => api.deleteLesson(DIALOGUE),
      () => api.shareLesson(DIALOGUE),
      () => api.stopSharing(DIALOGUE),
      () => api.updateLesson(DIALOGUE, { title: "Mine now" }),
      () => api.addVocab(DIALOGUE, input),
      () => api.updateVocab(word.id, { meaning: "x" }),
      () => api.deleteVocab(word.id),
      () => api.generateQuiz(READING),
    ])
      await expect(call()).rejects.toMatchObject({ code: "NOT_OWNER", status: HTTP_STATUS.FORBIDDEN });
    expect(JSON.stringify(db)).toBe(before);
  });
});

describe("results are private", () => {
  let db: MockDb;
  beforeEach(() => {
    db = createDb();
    shareWith(db, FRIEND, DIALOGUE, NO_TRANSCRIPT);
    server.resetHandlers(...createHandlers(db, "http://localhost", { quizDelayMs: 0 }));
  });
  const summaryOf = async (id: string) => (await listed()).find((l) => l.id === id)!;

  it("a second person sees no score or finished run from Kim's runs", async () => {
    expect((await summaryOf(DIALOGUE)).lastScorePercent).toEqual(expect.any(Number)); // Kim's fixture run
    db.signedInId = FRIEND;
    const summary = await summaryOf(DIALOGUE);
    expect(summary.lastScorePercent).toBeUndefined();
    expect(summary.lastSessionFinished).toBeUndefined();
  });

  it("a second person's runs and answers are theirs, and never change Kim's score", async () => {
    const kimScore = (await summaryOf(DIALOGUE)).lastScorePercent;
    db.signedInId = FRIEND;
    const run = await api.startQuiz(DIALOGUE, "MULTIPLE_CHOICE");
    const [q] = run.questions;
    const stored = await api.createAttempt({
      sessionId: run.sessionId,
      questionId: q.id,
      userAnswer: "x",
      correct: false,
    });
    expect(stored.userId).toBe(FRIEND);
    expect(db.sessions.find((s) => s.id === run.sessionId)!.userId).toBe(FRIEND);
    expect((await summaryOf(DIALOGUE)).lastScorePercent).toBe(0);

    db.signedInId = KIM;
    expect((await summaryOf(DIALOGUE)).lastScorePercent).toBe(kimScore);
  });

  it("refuses an answer in someone else's run", async () => {
    const kimRun = await api.startQuiz(DIALOGUE, "MULTIPLE_CHOICE");
    db.signedInId = FRIEND;
    const [q] = kimRun.questions;
    await expect(
      api.createAttempt({ sessionId: kimRun.sessionId, questionId: q.id, userAnswer: "x", correct: false }),
    ).rejects.toMatchObject({ status: HTTP_STATUS.NOT_FOUND });
  });

  it("gives back a lesson quiz run to go on with: its questions in order, its kind, the answers so far", async () => {
    const resumed = await api.resumeQuiz("ses_003_01"); // Kim's unfinished fixture run
    expect(resumed).toMatchObject({ sessionId: "ses_003_01", lessonId: NO_TRANSCRIPT, mode: "MIXED" });
    expect(resumed.questions.map((q) => q.id)).toEqual(db.sessions.find((s) => s.id === "ses_003_01")!.questionIds);
    expect(resumed.answers).toEqual([
      { questionId: "q_003_01_mf", userAnswer: "running late", correct: true },
      { questionId: "q_003_02_fill", userAnswer: "catch up", correct: true },
      { questionId: "q_003_03_nc", userAnswer: "sort out", correct: true },
    ]);

    const run = await api.startQuiz(DIALOGUE, "MULTIPLE_CHOICE");
    const [q] = run.questions;
    await api.createAttempt({ sessionId: run.sessionId, questionId: q.id, userAnswer: "a", correct: false });
    await api.createAttempt({ sessionId: run.sessionId, questionId: q.id, userAnswer: "b", correct: true });
    const again = await api.resumeQuiz(run.sessionId);
    expect(again.questions.map((x) => x.id)).toEqual(run.questions.map((x) => x.id));
    expect(again.answers).toEqual([{ questionId: q.id, userAnswer: "b", correct: true }]);
  });

  it("a run with a question that can no longer be asked cannot go on", async () => {
    // "sort out" (voc_003_03) has an unanswered question in the run; editing it makes that one stale.
    await api.updateVocab("voc_003_03", { meaning: "sắp xếp" });
    await expect(api.resumeQuiz("ses_003_01")).rejects.toMatchObject({
      code: "RUN_CHANGED",
      status: HTTP_STATUS.CONFLICT,
    });
  });

  it("never gives back someone else's run, or a review run", async () => {
    db.signedInId = FRIEND;
    await expect(api.resumeQuiz("ses_003_01")).rejects.toMatchObject({ status: HTTP_STATUS.NOT_FOUND });
    db.signedInId = KIM;
    const review = await api.startReview({ choice: "EVERYTHING_STUDIED", mode: "MIXED" });
    await expect(api.resumeQuiz(review.sessionId)).rejects.toMatchObject({ status: HTTP_STATUS.NOT_FOUND });
  });

  it("picks questions from the signed-in person's own answers only", async () => {
    // Kim answered q_001_03_mf wrong, so it comes back in every run for Kim (see "quiz" above).
    // With Kim's answers gone, it is picked like any other question: absent from some runs.
    db.signedInId = FRIEND;
    const ids = await Promise.all(Array.from({ length: 30 }, () => draw(DIALOGUE, "MULTIPLE_CHOICE")));
    expect(ids.some((qs) => !qs.some((q) => q.id === "q_001_03_mf"))).toBe(true);
  });
});

describe("a second lesson owner", () => {
  let db: MockDb;
  const OWNER_2 = "user_owner_2";
  beforeEach(() => {
    db = createDb();
    db.people.push({ id: OWNER_2, name: "Owner 2", firstName: "Owner", email: "owner2@example.com" });
    db.signedInId = OWNER_2;
    server.resetHandlers(...createHandlers(db, "http://localhost", { quizDelayMs: 0 }));
  });

  it("gets no topics suggested from Kim's topics", async () => {
    const lesson = await api.createLesson({
      level: "EASY",
      topicNames: [],
      transcriptSource: "LINK",
      link: "https://example.com/page",
    });
    expect(lesson.topics).toEqual([]);
  });

  it("gets their own topic for a name Kim also uses", async () => {
    const kims = db.lessons.flatMap((l) => l.topics).find((t) => t.name === "Society")!;
    const lesson = await api.createLesson({
      title: "Mine",
      level: "EASY",
      topicNames: ["society"],
      transcriptSource: "NONE",
      terms: ["get by"],
    });
    expect(lesson.topics).toHaveLength(1);
    expect(lesson.topics[0].id).not.toBe(kims.id);
  });
});

describe("POST /api/attempts", () => {
  it("refuses a question of the same lesson that is not in the run", async () => {
    const run = await api.startQuiz(DIALOGUE, "MULTIPLE_CHOICE");
    const [outside] = await draw(DIALOGUE, "FILL_IN");
    await expect(
      api.createAttempt({ sessionId: run.sessionId, questionId: outside.id, userAnswer: "x", correct: false }),
    ).rejects.toMatchObject({ code: "INVALID_REQUEST", status: HTTP_STATUS.BAD_REQUEST });
  });

  it("refuses a question from another lesson than the run's", async () => {
    const run = await api.startQuiz(DIALOGUE, "MULTIPLE_CHOICE");
    const other = (await draw(NO_TRANSCRIPT, "MULTIPLE_CHOICE"))[0];
    await expect(
      api.createAttempt({ sessionId: run.sessionId, questionId: other.id, userAnswer: "x", correct: false }),
    ).rejects.toMatchObject({ status: HTTP_STATUS.BAD_REQUEST });
  });
});

describe("a request the contract does not allow", () => {
  let db: MockDb;
  beforeEach(() => {
    db = createDb();
    server.resetHandlers(...createHandlers(db, "http://localhost", { quizDelayMs: 0 }));
  });
  const refused = { code: "INVALID_REQUEST", status: HTTP_STATUS.BAD_REQUEST };

  it("refuses an incomplete new word or change of a word, and saves nothing", async () => {
    const word = db.lessons.find((l) => l.id === DIALOGUE)!.vocab[0];
    const input = { term: "x", partOfSpeech: "NOUN" as const, meaning: "x", exampleExtra: "x", groupName: "x" };
    const before = JSON.stringify(db);
    for (const call of [
      () => api.addVocab(DIALOGUE, { ...input, term: "" }),
      () => api.addVocab(DIALOGUE, { ...input, meaning: undefined as never }), // left out of the JSON
      () => api.updateVocab(word.id, {}),
      () => api.updateVocab(word.id, { term: "" }),
    ])
      await expect(call()).rejects.toMatchObject(refused);
    expect(JSON.stringify(db)).toBe(before);
  });

  it("refuses an answer without `correct`, saving nothing, and a lesson list of an unknown level", async () => {
    const run = await api.startQuiz(DIALOGUE, "MULTIPLE_CHOICE");
    const answer = { sessionId: run.sessionId, questionId: run.questions[0].id, userAnswer: "x" };
    const before = JSON.stringify(db);
    await expect(api.createAttempt({ ...answer, correct: undefined as never })).rejects.toMatchObject(refused);
    expect(JSON.stringify(db)).toBe(before);
    await expect(api.listLessons({ level: "EXPERT" as never })).rejects.toMatchObject(refused);
  });
});

describe("review", () => {
  let db: MockDb;
  beforeEach(() => {
    db = createDb();
    server.resetHandlers(...createHandlers(db, "http://localhost", { quizDelayMs: 0 }));
  });
  const summaryOf = async (id: string) => (await listed()).find((l) => l.id === id)!;
  const answerIn = (run: QuizRun, questionId: string, correct: boolean) =>
    api.createAttempt({ sessionId: run.sessionId, questionId, userAnswer: correct ? "right" : "wrong", correct });
  const ofWord = (run: QuizRun, vocabId: string) => run.questions.find((q) => q.vocabId === vocabId)!.id;

  it("counts the words of each choice for the signed-in learner", async () => {
    // Kim's fixture runs, all over a week ago: les_001 (21/11) 10 words, 3 of them wrong; les_003 (25/11) 3 words right.
    expect(await api.reviewWordCounts()).toEqual({ MY_MISTAKES: 3, EVERYTHING_STUDIED: 13, THIS_WEEK: 0 });
  });

  it("this week's lessons hold every word of a lesson answered in during the last 7 days", async () => {
    const run = await api.startQuiz(NO_TRANSCRIPT, "MULTIPLE_CHOICE");
    await answerIn(run, run.questions[0].id, true);
    expect((await api.reviewWordCounts()).THIS_WEEK).toBe(3); // les_003's 4 words, less 1 with only stale questions
  });

  it("an answer in a review also makes its lesson one of this week's", async () => {
    const run = await api.startReview({ choice: "MY_MISTAKES", mode: "MULTIPLE_CHOICE" });
    await answerIn(run, run.questions[0].id, true);
    expect((await api.reviewWordCounts()).THIS_WEEK).toBe(10); // every word of les_001
  });

  it("counts only words a review can ask: not those with only stale questions, nor those of a lesson that is not READY", async () => {
    const word = (await api.getLesson(DIALOGUE)).vocab.find((v) => v.id === "voc_001_02")!;
    await api.updateVocab(word.id, { meaning: "nghĩa mới" });
    expect(await api.reviewWordCounts()).toEqual({ MY_MISTAKES: 2, EVERYTHING_STUDIED: 12, THIS_WEEK: 0 });
    db.lessons.find((l) => l.id === DIALOGUE)!.status = "GENERATING_QUIZ";
    expect(await api.reviewWordCounts()).toEqual({ MY_MISTAKES: 0, EVERYTHING_STUDIED: 3, THIS_WEEK: 0 }); // les_003's words
  });

  it("another learner's answers change none of the counts", async () => {
    shareWith(db, FRIEND, NO_TRANSCRIPT);
    db.signedInId = FRIEND;
    expect(await api.reviewWordCounts()).toEqual({ MY_MISTAKES: 0, EVERYTHING_STUDIED: 0, THIS_WEEK: 0 });
    const run = await api.startQuiz(NO_TRANSCRIPT, "MULTIPLE_CHOICE");
    await answerIn(run, run.questions[0].id, false);
    expect(await api.reviewWordCounts()).toEqual({ MY_MISTAKES: 1, EVERYTHING_STUDIED: 1, THIS_WEEK: 3 });

    db.signedInId = KIM;
    expect(await api.reviewWordCounts()).toEqual({ MY_MISTAKES: 3, EVERYTHING_STUDIED: 13, THIS_WEEK: 0 });
  });

  it("a word joins the mistake list on a wrong answer and leaves after 2 right answers in a row, not after 1", async () => {
    const word = (await api.getLesson(NO_TRANSCRIPT)).vocab[0].id;
    const mistakes = async () => (await api.reviewWordCounts()).MY_MISTAKES;
    const answerWord = async (correct: boolean) => {
      const run = await api.startQuiz(NO_TRANSCRIPT, "MULTIPLE_CHOICE");
      await answerIn(run, ofWord(run, word), correct);
    };
    await answerWord(false);
    expect(await mistakes()).toBe(4);
    await answerWord(true);
    expect(await mistakes()).toBe(4);
    await answerWord(true);
    expect(await mistakes()).toBe(3);
  });

  it("answers in a review count for the mistake list too", async () => {
    const run = await api.startReview({ choice: "MY_MISTAKES", mode: "MULTIPLE_CHOICE" });
    const word = run.questions[0].vocabId;
    const again = run.questions.filter((q) => q.vocabId === word);
    expect(again.length).toBeGreaterThanOrEqual(2); // 3 words: several questions each
    await answerIn(run, again[0].id, true);
    await answerIn(run, again[1].id, true);
    expect((await api.reviewWordCounts()).MY_MISTAKES).toBe(2);
  });

  it("a review run has 30 questions when enough exist, and its quiz run belongs to no lesson", async () => {
    const run = await api.startReview({
      choice: "PICKED_LESSONS",
      lessonIds: [DIALOGUE, NO_TRANSCRIPT],
      mode: "MULTIPLE_CHOICE",
    });
    expect(run.questions).toHaveLength(30);
    const session = db.sessions.find((s) => s.id === run.sessionId)!;
    expect(session.lessonId).toBeUndefined();
    expect(session.questionCount).toBe(30);
    expect(new Set(run.vocab.map((v) => v.id))).toEqual(new Set(run.questions.map((q) => q.vocabId)));
  });

  it("a run on fewer words holds every fresh question of the kind", async () => {
    const run = await api.startReview({ choice: "MY_MISTAKES", mode: "FILL_IN" });
    expect(run.questions).toHaveLength(6); // 3 words x 2 typing types
    expect(run.questions.every((q) => ["voc_001_02", "voc_001_03", "voc_001_04"].includes(q.vocabId))).toBe(true);
  });

  it("review answers do not change any lesson's last score or tag", async () => {
    const before = await summaryOf(DIALOGUE);
    const run = await api.startReview({ choice: "EVERYTHING_STUDIED", mode: "MULTIPLE_CHOICE" });
    for (const q of run.questions.slice(0, 5)) await answerIn(run, q.id, false);
    const after = await summaryOf(DIALOGUE);
    expect(after.lastScorePercent).toBe(before.lastScorePercent);
    expect(after.lastSessionFinished).toBe(before.lastSessionFinished);
  });

  it("refuses an answer to a question that is not in the review run", async () => {
    const run = await api.startReview({ choice: "MY_MISTAKES", mode: "FILL_IN" });
    const other = (await api.startQuiz(NO_TRANSCRIPT, "MULTIPLE_CHOICE")).questions[0];
    await expect(answerIn(run, other.id, true)).rejects.toMatchObject({ status: HTTP_STATUS.BAD_REQUEST });
  });

  it("refuses a choice with nothing to review, an empty pick and an unknown choice", async () => {
    await expect(api.startReview({ choice: "THIS_WEEK", mode: "MIXED" })).rejects.toMatchObject({
      status: HTTP_STATUS.BAD_REQUEST,
    });
    await expect(api.startReview({ choice: "PICKED_LESSONS", lessonIds: [], mode: "MIXED" })).rejects.toMatchObject({
      status: HTTP_STATUS.BAD_REQUEST,
    });
    await expect(api.startReview({ choice: "X" as never, mode: "MIXED" })).rejects.toMatchObject({
      status: HTTP_STATUS.BAD_REQUEST,
    });
    await expect(
      api.startReview({ choice: "PICKED_LESSONS", lessonIds: DIALOGUE as never, mode: "MIXED" }),
    ).rejects.toMatchObject({
      status: HTTP_STATUS.BAD_REQUEST,
      message: "lessonIds must be a list of lesson ids",
    });
    // A lesson that is not READY gives no words.
    await expect(
      api.startReview({ choice: "PICKED_LESSONS", lessonIds: [READING], mode: "MIXED" }),
    ).rejects.toMatchObject({ status: HTTP_STATUS.BAD_REQUEST });
  });

  it("a review is drawn from the signed-in learner's own mistake list", async () => {
    shareWith(db, FRIEND, DIALOGUE);
    db.signedInId = FRIEND;
    await expect(api.startReview({ choice: "MY_MISTAKES", mode: "MIXED" })).rejects.toMatchObject({
      status: HTTP_STATUS.BAD_REQUEST,
    });
  });
});

describe("dashboard", () => {
  const SYDNEY = "Australia/Sydney"; // +11:00 in December
  let db: MockDb;
  beforeEach(() => {
    db = createDb();
    server.resetHandlers(...createHandlers(db, "http://localhost", { quizDelayMs: 0 }));
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-03T01:00:00.000Z")); // 12:00 on 3 Dec in Sydney
  });
  afterEach(() => vi.useRealTimers());

  let n = 0;
  const answerAt = (
    answeredAt: string,
    {
      vocabId = "voc_001_01",
      correct = true,
      sessionId = "ses_x",
      questionType = "EN_TO_NATIVE",
    }: { vocabId?: string; correct?: boolean; sessionId?: string; questionType?: QuestionType } = {},
  ) =>
    db.attempts.push({
      id: `att_x_${n++}`,
      sessionId,
      questionId: "q_x",
      vocabId,
      questionType,
      userAnswer: "",
      correct,
      userId: db.signedInId!,
      answeredAt: new Date(answeredAt).toISOString(),
    });
  const finishAt = (answeredAt: string) => {
    const sessionId = `ses_f_${n}`;
    db.sessions.push({
      id: sessionId,
      userId: db.signedInId!,
      mode: "MIXED",
      questionCount: 1,
      questionIds: [], // not read here
      startedAt: answeredAt,
    });
    answerAt(answeredAt, { sessionId });
  };
  const answerIn = (run: QuizRun, questionId: string, correct = true) =>
    api.createAttempt({ sessionId: run.sessionId, questionId, userAnswer: "x", correct });

  it("shows Kim's fixture numbers: 1 studied lesson, 3 words on the mistake list, les_003 to continue", async () => {
    const d = await api.dashboard(SYDNEY);
    expect(d).toMatchObject({ streak: 0, studiedLessons: 1, learnedWords: 0, mistakeListSize: 3, totalAnswers: 13 });
    expect(d.continueLesson).toMatchObject({
      id: NO_TRANSCRIPT,
      sessionId: "ses_003_01",
      answeredCount: 3,
      questionCount: 9,
    });
    expect(d.answersPerDay.map((x) => x.date)).toEqual([
      "2026-11-27",
      "2026-11-28",
      "2026-11-29",
      "2026-11-30",
      "2026-12-01",
      "2026-12-02",
      "2026-12-03",
    ]);
  });

  it("counts the streak by the learner's time zone: a run finished late at night counts for that day by their clock", async () => {
    finishAt("2026-12-01T12:30:00Z"); // 23:30 on 1 Dec in Sydney, 12:30 on 1 Dec in UTC
    finishAt("2026-12-01T13:30:00Z"); // 00:30 on 2 Dec in Sydney, 13:30 on 1 Dec in UTC
    expect((await api.dashboard(SYDNEY)).streak).toBe(2); // 1 and 2 Dec, kept alive until today's first finished run
    expect((await api.dashboard("UTC")).streak).toBe(0); // both on 1 Dec in UTC, where 2 Dec was missed (now 01:00 on 3 Dec)
    expect((await api.dashboard("America/Los_Angeles")).streak).toBe(1); // both on 1 Dec there, yesterday (now 17:00 on 2 Dec)
  });

  it("keeps the streak alive yesterday until today's first finished run, and today's run adds to it", async () => {
    finishAt("2026-12-01T01:00:00Z");
    finishAt("2026-12-02T01:00:00Z");
    expect((await api.dashboard(SYDNEY)).streak).toBe(2);
    finishAt("2026-12-03T00:30:00Z");
    expect((await api.dashboard(SYDNEY)).streak).toBe(3);
  });

  it("a study day needs a finished run: a lesson quiz or a review, on the day of its last answer", async () => {
    const review = await api.startReview({ choice: "MY_MISTAKES", mode: "MULTIPLE_CHOICE" });
    for (const q of review.questions.slice(1)) await answerIn(review, q.id);
    expect((await api.dashboard(SYDNEY)).streak).toBe(0); // answers today, but one question left
    await answerIn(review, review.questions[0].id, false); // wrong still finishes it
    expect((await api.dashboard(SYDNEY)).streak).toBe(1);
  });

  it("a whole missed day sets the streak to 0", async () => {
    finishAt("2026-11-30T01:00:00Z");
    finishAt("2026-12-01T01:00:00Z"); // nothing on 2 Dec in Sydney
    expect((await api.dashboard(SYDNEY)).streak).toBe(0);
  });

  it("counts answers on each of the last 7 days by the learner's clock, reviews included", async () => {
    answerAt("2026-11-26T01:00:00Z"); // before the 7 days
    answerAt("2026-11-27T01:00:00Z");
    answerAt("2026-12-02T13:30:00Z"); // 00:30 on 3 Dec in Sydney
    const run = await api.startReview({ choice: "MY_MISTAKES", mode: "MULTIPLE_CHOICE" });
    await answerIn(run, run.questions[0].id);
    const counts = (await api.dashboard(SYDNEY)).answersPerDay.map((x) => x.answers);
    expect(counts).toEqual([1, 0, 0, 0, 0, 0, 2]);
  });

  it("studied lessons count finished lesson quiz runs only; reviews do not count", async () => {
    const review = await api.startReview({
      choice: "PICKED_LESSONS",
      lessonIds: [NO_TRANSCRIPT],
      mode: "MULTIPLE_CHOICE",
    });
    for (const q of review.questions) await answerIn(review, q.id);
    expect((await api.dashboard(SYDNEY)).studiedLessons).toBe(1);

    const run = await api.startQuiz(NO_TRANSCRIPT, "MULTIPLE_CHOICE");
    for (const q of run.questions.slice(1)) await answerIn(run, q.id);
    expect((await api.dashboard(SYDNEY)).studiedLessons).toBe(1); // one question left
    await answerIn(run, run.questions[0].id);
    expect((await api.dashboard(SYDNEY)).studiedLessons).toBe(2);
  });

  it("a lesson stays studied after a later unfinished run", async () => {
    const run = await api.startQuiz(DIALOGUE, "MULTIPLE_CHOICE");
    await answerIn(run, run.questions[0].id);
    expect((await api.dashboard(SYDNEY)).studiedLessons).toBe(1);
  });

  it("counts a word as learned by the days on the learner's clock (S5-AC4)", async () => {
    // Kim's fixture run typed voc_001_01 at 20:11 on 21 Nov in Sydney. This choice is the same day in UTC.
    answerAt("2026-11-21T14:00:00Z"); // 01:00 on 22 Nov in Sydney
    expect((await api.dashboard(SYDNEY)).learnedWords).toBe(1);
    expect((await api.dashboard("UTC")).learnedWords).toBe(0);
  });

  it("Continue is the lesson with the most recent unfinished quiz run, with its last score", async () => {
    const first = await api.startQuiz(NO_TRANSCRIPT, "MULTIPLE_CHOICE");
    await answerIn(first, first.questions[0].id, false);
    vi.setSystemTime(new Date("2026-12-03T02:00:00.000Z"));
    const second = await api.startQuiz(DIALOGUE, "MULTIPLE_CHOICE");
    await answerIn(second, second.questions[0].id, true);
    let d = await api.dashboard(SYDNEY);
    expect(d.continueLesson).toMatchObject({
      id: DIALOGUE,
      lastScorePercent: 100,
      lastSessionFinished: false,
      answeredCount: 1,
      questionCount: second.questions.length,
    });
    await answerIn(second, second.questions[0].id); // answered again: still 1 question
    await answerIn(second, second.questions[1].id);
    expect((await api.dashboard(SYDNEY)).continueLesson?.answeredCount).toBe(2);

    for (const q of second.questions.slice(1)) await answerIn(second, q.id);
    d = await api.dashboard(SYDNEY);
    expect(d.continueLesson).toMatchObject({ id: NO_TRANSCRIPT, lastScorePercent: 0 });
  });

  it("Continue leaves out a lesson whose quiz cannot run (not READY)", async () => {
    const run = await api.startQuiz(NO_TRANSCRIPT, "MULTIPLE_CHOICE");
    await answerIn(run, run.questions[0].id);
    expect((await api.dashboard(SYDNEY)).continueLesson?.id).toBe(NO_TRANSCRIPT);
    db.lessons.find((l) => l.id === NO_TRANSCRIPT)!.status = "GENERATING_QUIZ";
    expect((await api.dashboard(SYDNEY)).continueLesson).toBeUndefined();
  });

  it("an unfinished review is never a lesson to continue", async () => {
    db.sessions = db.sessions.filter((s) => s.id !== "ses_003_01"); // leave out Kim's unfinished fixture run
    db.attempts = db.attempts.filter((a) => a.sessionId !== "ses_003_01");
    const run = await api.startReview({ choice: "MY_MISTAKES", mode: "MULTIPLE_CHOICE" });
    await answerIn(run, run.questions[0].id);
    expect((await api.dashboard(SYDNEY)).continueLesson).toBeUndefined();
  });

  it("the mistake list size matches S6's My mistakes", async () => {
    const run = await api.startQuiz(NO_TRANSCRIPT, "MULTIPLE_CHOICE");
    await answerIn(run, run.questions[0].id, false);
    expect((await api.dashboard(SYDNEY)).mistakeListSize).toBe(4);
    expect((await api.reviewWordCounts()).MY_MISTAKES).toBe(4);
  });

  it("lists up to 5 words of the mistake list, the most recently missed first", async () => {
    const before = (await api.dashboard(SYDNEY)).mistakeWords;
    expect(before).toHaveLength(3); // Kim's fixture list
    const run = await api.startQuiz(NO_TRANSCRIPT, "MULTIPLE_CHOICE");
    const words = new Map(db.lessons.flatMap((l) => l.vocab).map((v) => [v.id, v.term]));
    const missed = [];
    for (const [i, q] of run.questions.slice(0, 4).entries()) {
      vi.setSystemTime(new Date(Date.parse("2026-12-03T02:00:00.000Z") + i * 60_000));
      await answerIn(run, q.id, false);
      missed.unshift(q.vocabId);
    }
    const d = await api.dashboard(SYDNEY);
    expect(d.mistakeListSize).toBe(3 + new Set(missed).size);
    expect(d.mistakeWords).toHaveLength(5);
    expect(d.mistakeWords[0]).toEqual({ vocabId: missed[0], term: words.get(missed[0]) });
    const newest = [...new Set(missed)];
    expect(d.mistakeWords.map((w) => w.vocabId).slice(0, newest.length)).toEqual(newest);
  });

  it("another learner's answers change none of the numbers", async () => {
    shareWith(db, FRIEND, DIALOGUE, NO_TRANSCRIPT);
    const before = await api.dashboard(SYDNEY);
    db.signedInId = FRIEND;
    expect(await api.dashboard(SYDNEY)).toMatchObject({
      streak: 0,
      studiedLessons: 0,
      learnedWords: 0,
      mistakeListSize: 0,
      totalAnswers: 0,
    });
    const run = await api.startQuiz(NO_TRANSCRIPT, "MULTIPLE_CHOICE");
    await answerIn(run, run.questions[0].id, false);
    for (const q of run.questions.slice(1)) await answerIn(run, q.id);
    answerAt("2026-12-01T01:00:00Z", { questionType: "FILL_TYPING" }); // voc_001_01, learned by the friend
    answerAt("2026-12-02T01:00:00Z");
    const friend = await api.dashboard(SYDNEY);
    expect(friend).toMatchObject({ streak: 1, studiedLessons: 1, totalAnswers: run.questions.length + 2 });
    expect(friend.learnedWords).toBeGreaterThan(0);

    db.signedInId = KIM;
    expect(await api.dashboard(SYDNEY)).toEqual(before);
  });

  it("refuses a missing or unknown time zone", async () => {
    await expect(api.dashboard("")).rejects.toMatchObject({ status: HTTP_STATUS.BAD_REQUEST });
    await expect(api.dashboard("Mars/Olympus")).rejects.toMatchObject({ status: HTTP_STATUS.BAD_REQUEST });
  });
});

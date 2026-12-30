// @vitest-environment jsdom
// S5 Dashboard (screens.md, "S5 - Dashboard"), rendered through the app's own routes.
import { fireEvent, screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HTTP_STATUS } from "../../constants/http";
import { createDb, FRIEND, KIM, type MockDb } from "../../mocks/db";
import { routes } from "../../routes";
import { origin, renderRoutes } from "../../test/render";

const DIALOGUE = "les_001";
const NO_TRANSCRIPT = "les_003";

// One answer by a learner in a new unfinished quiz run of the lesson, at the given moment.
function unfinishedRun(db: MockDb, lessonId: string, answeredAt: string, correct: boolean, userId = KIM) {
  const sessionId = `ses_test_${lessonId}_${userId}`;
  const words = new Set(db.lessons.find((l) => l.id === lessonId)!.vocab.map((v) => v.id));
  const questionIds = db.questions.filter((q) => words.has(q.vocabId) && !q.stale).map((q) => q.id);
  const question = db.questions.find((q) => q.id === questionIds[0])!;
  db.sessions.push({
    id: sessionId,
    userId,
    lessonId,
    mode: "MIXED",
    questionCount: 10,
    questionIds: questionIds.slice(0, 10),
    startedAt: answeredAt,
  });
  db.attempts.push({
    id: `att_test_${sessionId}`,
    sessionId,
    questionId: question.id,
    vocabId: question.vocabId,
    questionType: question.type,
    userAnswer: "x",
    correct,
    userId,
    answeredAt,
  });
}

// A finished one-question quiz run by a learner: of a lesson, or a review when lessonId is undefined.
function finishedRun(db: MockDb, lessonId: string | undefined, answeredAt: string, userId = KIM) {
  const sessionId = `ses_done_${db.sessions.length}`;
  const words = new Set(db.lessons.find((l) => l.id === (lessonId ?? DIALOGUE))!.vocab.map((v) => v.id));
  const question = db.questions.find((q) => words.has(q.vocabId) && !q.stale)!;
  db.sessions.push({
    id: sessionId,
    userId,
    lessonId,
    mode: "MIXED",
    questionCount: 1,
    questionIds: [question.id],
    startedAt: answeredAt,
  });
  db.attempts.push({
    id: `att_${sessionId}`,
    sessionId,
    questionId: question.id,
    vocabId: question.vocabId,
    questionType: question.type,
    userAnswer: "x",
    correct: true,
    userId,
    answeredAt,
  });
}

const regionText = (name: string) => screen.getByRole("region", { name }).textContent;
const stat = (name: string) =>
  within(screen.getByRole("region", { name: "My progress" })).getByText(name).nextElementSibling?.textContent;

async function open(options: { db?: MockDb; as?: string } = {}) {
  const r = renderRoutes(routes, { url: "/", ...options });
  await screen.findByRole("heading", { name: /^Good (morning|afternoon|evening)/, level: 1 });
  await screen.findByRole("region", { name: "My progress" });
  return r;
}

describe("S5 Dashboard", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-03T01:00:00.000Z"));
  });
  afterEach(() => vi.useRealTimers());

  it("greets the learner by first name and the time of day on their clock", async () => {
    vi.setSystemTime(new Date(2026, 11, 3, 9, 30)); // 9:30 on the device's own clock
    await open();
    expect(await screen.findByRole("heading", { name: "Good morning, Kim", level: 1 })).toBeTruthy();
  });

  it("opens at the app's address with the learner's own numbers", async () => {
    const db = createDb();
    // Kim's finished fixture run, moved so that its last answer falls today: a study day today.
    const shift = Date.now() - Date.parse("2026-11-21T20:20:00+11:00") - 60 * 60 * 1000;
    for (const a of db.attempts)
      if (a.sessionId === "ses_001_01") a.answeredAt = new Date(Date.parse(a.answeredAt) + shift).toISOString();
    await open({ db });
    // Kim's fixture runs: 1 finished lesson, 3 words wrong, none right twice in a row yet.
    expect(regionText("Streak")).toMatch(/1 day in a row!/);
    expect(stat("Studied lessons")).toBe("1");
    expect(stat("Learned words")).toBe("0");
    expect(regionText("Next up")).toMatch(/3 words you keep missing/);
    const words = within(screen.getByRole("list", { name: "Words you keep missing" })).getAllByRole("listitem");
    expect(words).toHaveLength(3);
    for (const w of words) expect(w.textContent).toMatch(/\w/);
  });

  it("shows another learner only their own numbers", async () => {
    const db = createDb();
    unfinishedRun(db, DIALOGUE, "2026-12-02T02:00:00.000Z", false, FRIEND); // one wrong answer by the friend
    await open({ db, as: FRIEND });
    expect(regionText("Streak")).toMatch(/0 days\. Finish a quiz today to start a new streak\./); // a run left unfinished
    expect(stat("Studied lessons")).toBe("0");
    expect(stat("Learned words")).toBe("0");
    expect(regionText("Next up")).toMatch(/1 word you keep missing/);
    expect(within(screen.getByRole("list", { name: "Words you keep missing" })).getAllByRole("listitem")).toHaveLength(
      1,
    );
  });

  it("shows a new learner where to start, with nothing to review yet", async () => {
    const { user, router } = await open({ as: FRIEND }); // the friend has answered nothing
    expect(regionText("Streak")).toMatch(/0 days\. Finish a quiz today to start your streak\./);
    expect(stat("Studied lessons")).toBe("0");
    expect(screen.queryByRole("region", { name: "Continue" })).toBeNull();
    const next = screen.getByRole("region", { name: "Next up" });
    expect(next.textContent).toMatch(/Words you miss in quizzes will show up here\./);
    expect(next.textContent).not.toMatch(/words you keep missing/);
    expect(within(next).getByRole<HTMLButtonElement>("button", { name: "Review" }).disabled).toBe(true);
    expect(within(next).queryByRole("link", { name: "Review" })).toBeNull();
    const start = screen.getByRole("region", { name: "Start here" });
    expect(within(start).getByText("Choose your first lesson")).toBeTruthy();
    await user.click(within(start).getByRole("link", { name: "Lessons" }));
    expect(router.state.location.pathname).toBe("/lessons");
  });

  it("shows the answers on each of the last 7 days, today last", async () => {
    const db = createDb();
    db.attempts.push({ ...db.attempts[0], id: "att_today", answeredAt: new Date().toISOString() });
    await open({ db });
    const days = within(screen.getByRole("list", { name: "Answers in the last 7 days" })).getAllByRole("listitem");
    expect(days).toHaveLength(7);
    expect(days[6].textContent).toMatch(/Today.*1 answer$/);
    expect(days[0].textContent).toMatch(/0 answers$/);
  });

  it("the (i) beside My progress says what each number means; Escape closes it", async () => {
    const { user } = await open({ db: createDb() });
    const info = screen.getByRole("button", { name: "What these numbers mean" });
    expect(info.getAttribute("aria-expanded")).toBe("false");
    await user.click(info);
    expect(info.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByText(/lessons where you finished at least one quiz/)).toBeTruthy();
    expect(screen.getByText(/words you got right the last 2 times/)).toBeTruthy();
    await user.keyboard("{Escape}");
    expect(info.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(info);
    await user.click(info);
    await user.click(screen.getByRole("heading", { level: 1 })); // a press outside closes it too
    expect(info.getAttribute("aria-expanded")).toBe("false");
  });

  it("keeps the (i) card open on a press on its text, also after leaving the window and back; Tab closes it", async () => {
    const { user } = await open();
    const info = screen.getByRole("button", { name: "What these numbers mean" });
    await user.click(info);
    await user.tab();
    expect(info.getAttribute("aria-expanded")).toBe("false");
    await user.click(info);
    await user.click(screen.getByText(/words you got right/));
    expect(info.getAttribute("aria-expanded")).toBe("true");

    // Another window, later: the browser takes the focus from the element that has it, then gives it back.
    await new Promise((resolve) => setTimeout(resolve, 50)); // the press is well over
    const focused = document.activeElement!;
    fireEvent.blur(focused); // with focusout
    fireEvent(window, new FocusEvent("blur"));
    fireEvent(window, new FocusEvent("focus"));
    fireEvent.focus(focused); // with focusin
    expect(info.getAttribute("aria-expanded")).toBe("true");

    await user.tab();
    expect(info.getAttribute("aria-expanded")).toBe("false");
  });

  it("shows an error with Try again when the progress fails to load", async () => {
    const fail = http.get(
      `${origin}/api/dashboard`,
      () => HttpResponse.json({ message: "Server is down" }, { status: HTTP_STATUS.INTERNAL_SERVER_ERROR }),
      { once: true },
    );
    const { user } = renderRoutes(routes, { url: "/", overrides: [fail] });
    expect((await screen.findByRole("alert")).textContent).toContain("Could not load your progress: Server is down");
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("region", { name: "My progress" })).toBeTruthy();
  });

  it("Continue opens the lesson with the most recent unfinished quiz run in S4, with its tag", async () => {
    const db = createDb();
    unfinishedRun(db, NO_TRANSCRIPT, "2026-12-02T01:00:00.000Z", true);
    unfinishedRun(db, DIALOGUE, "2026-12-02T02:00:00.000Z", false);
    unfinishedRun(db, NO_TRANSCRIPT, "2026-12-02T03:00:00.000Z", true, FRIEND); // not Kim's
    const { user, router } = await open({ db });
    const box = screen.getByRole("region", { name: "Continue" });
    expect(within(box).getByText("A garden for all ages")).toBeTruthy();
    expect(within(box).getByText("In progress")).toBeTruthy();
    expect(within(box).getByText("1 of 10 questions")).toBeTruthy();
    const runs = db.sessions.length;
    await user.click(within(box).getByRole("link", { name: /Continue/ }));
    expect(router.state.location.pathname).toBe(`/lessons/${DIALOGUE}/quiz`);
    expect(await screen.findByRole("heading", { name: /^Quiz: / })).toBeTruthy();
    // The same run goes on (S5-AC6): no new run, and the answer already given is there.
    expect(await screen.findByText("1 of 10 answered")).toBeTruthy();
    expect(db.sessions).toHaveLength(runs);
  });

  it("shows Welcome back in place of Continue when there is no unfinished quiz run", async () => {
    const db = createDb();
    db.sessions = db.sessions.filter((s) => s.id !== "ses_003_01"); // Kim's unfinished fixture run
    db.attempts = db.attempts.filter((a) => a.sessionId !== "ses_003_01");
    const { user, router } = await open({ db });
    expect(screen.queryByRole("region", { name: "Continue" })).toBeNull();
    expect(screen.queryByRole("region", { name: "Start here" })).toBeNull(); // only for a learner with no answers
    const back = screen.getByRole("region", { name: "Welcome back" });
    expect(within(back).getByText("Pick your next lesson")).toBeTruthy();
    await user.click(within(back).getByRole("link", { name: "Lessons" }));
    expect(router.state.location.pathname).toBe("/lessons");
  });

  it("never takes a learner whose answers are all long ago for new", async () => {
    const db = createDb();
    finishedRun(db, undefined, "2026-10-01T01:00:00.000Z", FRIEND); // one review, two months ago, answered right
    await open({ db, as: FRIEND });
    expect(stat("Studied lessons")).toBe("0");
    expect(stat("Learned words")).toBe("0");
    expect(screen.queryByRole("region", { name: "Start here" })).toBeNull();
    expect(screen.getByRole("region", { name: "Welcome back" })).toBeTruthy();
    expect(regionText("Streak")).toMatch(/start a new streak/);
    const next = screen.getByRole("region", { name: "Next up" });
    expect(next.textContent).toMatch(/0 words you keep missing/);
    expect(within(next).getByRole("link", { name: "Review" })).toBeTruthy();
  });

  it("counts a study day only for a finished quiz run, a lesson quiz or a review", async () => {
    const db = createDb();
    finishedRun(db, undefined, "2026-12-02T01:00:00.000Z", FRIEND); // a review finished yesterday
    finishedRun(db, DIALOGUE, "2026-12-03T00:30:00.000Z", FRIEND); // a lesson quiz finished today
    await open({ db, as: FRIEND });
    expect(regionText("Streak")).toMatch(/2 days in a row!/);
  });

  it("does not count a day with answers but no finished run", async () => {
    const db = createDb();
    unfinishedRun(db, DIALOGUE, "2026-12-03T00:30:00.000Z", true, FRIEND); // one answer today, run unfinished
    await open({ db, as: FRIEND });
    expect(regionText("Streak")).toMatch(/0 days/);
    expect(regionText("My progress")).toMatch(/Today\s*1 answer/); // the chart still counts the answer
  });

  it("Review opens S6 with My mistakes chosen", async () => {
    const { user, router } = await open();
    await user.click(within(screen.getByRole("region", { name: "Next up" })).getByRole("link", { name: "Review" }));
    expect(router.state.location.pathname).toBe("/review");
    expect((await screen.findByRole<HTMLInputElement>("radio", { name: "My mistakes" })).checked).toBe(true);
  });

  it("Review opens S6 with Everything I've studied when the mistake list is empty", async () => {
    const db = createDb();
    for (const a of db.attempts) a.correct = true;
    const { user } = await open({ db });
    expect(regionText("Next up")).toMatch(/0 words you keep missing/);
    await user.click(within(screen.getByRole("region", { name: "Next up" })).getByRole("link", { name: "Review" }));
    expect((await screen.findByRole<HTMLInputElement>("radio", { name: "Everything I've studied" })).checked).toBe(
      true,
    );
  });
});

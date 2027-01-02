// @vitest-environment jsdom
import { act, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { HTTP_STATUS } from "../../constants/http";
import { createDb, FRIEND, type MockDb } from "../../mocks/db";
import { routes as appRoutes } from "../../routes";
import { origin, renderRoutes, server } from "../../test/render";
import { shareWith } from "../../test/share";
import type { QuizMode } from "../../types";
import { hintLines } from "./run/hint";
import { QuizPage } from "./QuizPage";
import { ReviewPage } from "./review/ReviewPage";

const routes = [
  { path: "/lessons/:id", element: <p>Lesson page</p> },
  { path: "/lessons/:id/quiz", element: <QuizPage /> },
  { path: "/review", element: <ReviewPage /> },
];

const DIALOGUE = "/lessons/les_001/quiz"; // 10 words, all questions fresh
const NO_TRANSCRIPT = "/lessons/les_003/quiz"; // 4 words, one with only stale questions
const FAILED = "/lessons/les_002/quiz";

const cards = () => screen.queryAllByRole("article");
const questionOf = (db: MockDb, card: HTMLElement) => db.questions.find((q) => `question-${q.id}` === card.id)!;
const progress = () => screen.getByText(/answered$/).textContent;
const KIND_LABELS = { MIXED: "Mixed", MULTIPLE_CHOICE: "Multiple choice", FILL_IN: "Fill-in" } as const;
const kindRadio = (kind: keyof typeof KIND_LABELS) =>
  within(screen.getByRole("group", { name: "Kind of questions" })).getByRole<HTMLInputElement>("radio", {
    name: KIND_LABELS[kind],
  });

// The old run leaves the screen as soon as the kind changes, so any card after that is the new run's.
async function start(
  url: string,
  { db = createDb(), kind = "MIXED", as }: { db?: MockDb; kind?: QuizMode; as?: string } = {},
) {
  const r = renderRoutes(routes, { url, db, as });
  await waitFor(() => expect(cards().length).toBeGreaterThan(0));
  if (!kindRadio(kind).checked) {
    const before = db.sessions.length;
    await r.user.click(kindRadio(kind));
    await waitFor(() => expect(db.sessions).toHaveLength(before + 1));
    await waitFor(() => expect(cards().length).toBeGreaterThan(0));
  }
  return r;
}

type User = Awaited<ReturnType<typeof start>>["user"];

async function tapOption(user: User, db: MockDb, card: HTMLElement, right: boolean) {
  const q = questionOf(db, card);
  const wrong = q.options!.find((o) => o !== q.answer)!;
  await user.click(within(card).getByRole("button", { name: right ? q.answer : wrong }));
}

describe("S4 Quiz", () => {
  it("starts a Mixed run as soon as the page opens, with no start button, and only one run", async () => {
    const db = createDb();
    const before = db.sessions.length;
    await start(DIALOGUE, { db });
    expect(screen.queryByRole("button", { name: "Start" })).toBeNull();
    expect(db.sessions).toHaveLength(before + 1);
    expect(db.sessions.at(-1)?.mode).toBe("MIXED");
  });

  it("has a Kind of questions switch with all three kinds, Mixed chosen", async () => {
    await start(DIALOGUE);
    expect(kindRadio("MIXED").checked).toBe(true);
    const kinds = within(screen.getByRole("group", { name: "Kind of questions" })).getAllByRole<HTMLInputElement>(
      "radio",
    );
    expect(kinds.map((o) => [o.labels?.[0]?.textContent, o.disabled])).toEqual([
      ["Mixed", false],
      ["Multiple choice", false],
      ["Fill-in", false],
    ]);
  });

  it("says a lesson whose quiz failed has no quiz yet", async () => {
    renderRoutes(routes, { url: FAILED });
    expect(await screen.findByText("This lesson has no quiz yet.")).toBeTruthy();
    expect(screen.queryByRole("article")).toBeNull();
  });

  it("offers to try again when the lesson cannot be loaded, and then opens the quiz", async () => {
    const failOnce = http.get(
      `${origin}/api/lessons/les_001`,
      () => HttpResponse.json({ message: "Something broke" }, { status: HTTP_STATUS.INTERNAL_SERVER_ERROR }),
      { once: true },
    );
    const { user } = renderRoutes(routes, { url: DIALOGUE, overrides: [failOnce] });
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("Could not load lesson");

    await user.click(within(alert).getByRole("button", { name: "Try again" }));
    await waitFor(() => expect(cards().length).toBeGreaterThan(0));
  });

  it("goes back to the lesson", async () => {
    const { user, router } = await start(DIALOGUE);
    await user.click(screen.getByRole("link", { name: "Back to lesson" }));
    expect(router.state.location.pathname).toBe("/lessons/les_001");
  });
});

describe("S4 Quiz, Mixed", () => {
  it("asks for more typing on the words the learner last got right", async () => {
    await start(DIALOGUE);
    expect(cards()).toHaveLength(30);
    expect(progress()).toBe("0 of 30 answered");
    const typed = cards().filter((c) => within(c).queryByRole("textbox", { name: "Your answer" }));
    // Kim's fixture run: 7 words right (2 typed questions each), 3 wrong (1 each).
    expect(typed).toHaveLength(17);
    for (const card of cards().filter((c) => !typed.includes(c)))
      expect(within(card).getAllByRole("button", { name: (n) => n !== "Hint" })).toHaveLength(4);
  });
});

describe("S4 Quiz, Fill-in", () => {
  const box = (card: HTMLElement) => within(card).getByRole<HTMLInputElement>("textbox", { name: "Your answer" });
  const cardFor = (db: MockDb, questionId: string) => cards().find((c) => questionOf(db, c).id === questionId)!;

  it("gives each word both typed questions", async () => {
    const db = createDb();
    await start(DIALOGUE, { db, kind: "FILL_IN" });
    expect(cards()).toHaveLength(20);
    expect(cards().every((c) => box(c))).toBe(true);
    expect(box(cards()[0]).maxLength).toBe(500);
    expect(db.sessions.at(-1)).toMatchObject({ mode: "FILL_IN", questionCount: 20 });
  });

  it("marks a typed answer on Enter, in any case, and saves what was typed", async () => {
    const db = createDb();
    const { user } = await start(DIALOGUE, { db, kind: "FILL_IN" });
    const card = cards()[0];
    const q = questionOf(db, card);
    await user.type(box(card), ` ${q.answer.toUpperCase()}{Enter}`);

    expect(within(card).getByText("Correct!")).toBeTruthy();
    expect(box(card).readOnly).toBe(true);
    expect(progress()).toBe("1 of 20 answered");
    await waitFor(() =>
      expect(db.attempts.at(-1)).toMatchObject({ questionId: q.id, userAnswer: q.answer.toUpperCase(), correct: true }),
    );
  });

  it("puts the cursor in the next typed box after Enter (S4-AC4)", async () => {
    const db = createDb();
    const { user } = await start(DIALOGUE, { db, kind: "FILL_IN" });
    const [first, second] = cards();
    await user.type(box(first), `${questionOf(db, first).answer}{Enter}`);
    expect(document.activeElement).toBe(box(second));
  });

  it("counts an accepted answer as correct", async () => {
    const db = createDb();
    const { user } = await start(DIALOGUE, { db, kind: "FILL_IN" });
    const card = cardFor(db, "q_001_03_fill"); // answer "fill a void", also accepts "fill the void"
    await user.type(box(card), "fill the void{Enter}");
    expect(within(card).getByText("Correct!")).toBeTruthy();
  });

  it("a wrong answer shows the correct answer and the example from the lesson", async () => {
    const db = createDb();
    const { user } = await start(DIALOGUE, { db, kind: "FILL_IN" });
    const card = cardFor(db, "q_001_03_fill");
    await user.type(box(card), "fil a void{Enter}");

    expect(within(card).getByText(/Correct answer:/).textContent).toContain("fill a void");
    expect(within(card).getByText(/Example:/)).toBeTruthy();
    await waitFor(() => expect(db.attempts.at(-1)).toMatchObject({ questionId: "q_001_03_fill", correct: false }));
  });

  it("does nothing on Enter in an empty box", async () => {
    const db = createDb();
    const attempts = db.attempts.length;
    const { user } = await start(DIALOGUE, { db, kind: "FILL_IN" });
    const card = cards()[0];
    await user.type(box(card), "   {Enter}");

    expect(within(card).queryByRole("status")).toBeNull();
    expect(box(card).readOnly).toBe(false);
    expect(progress()).toBe("0 of 20 answered");
    expect(db.attempts).toHaveLength(attempts);
  });

  it("shows one _ per letter in the answer box, and the first letters in the 💡 hint", async () => {
    const db = createDb();
    const { user } = await start(DIALOGUE, { db, kind: "FILL_IN" });
    const card = cardFor(db, "q_001_03_fill");
    expect(box(card).placeholder).toBe("_ _ _ _   _   _ _ _ _");

    await user.click(within(card).getByRole("button", { name: "Hint" }));
    expect(within(card).getByText("Bắt đầu bằng: f... a... v...")).toBeTruthy();
    expect(within(card).queryByText(/_ _/)).toBeNull();
  });

  it("a meaning-to-word question shows only the meaning; the English sentence is in the 💡 hint", async () => {
    const db = createDb();
    const { user } = await start(DIALOGUE, { db, kind: "FILL_IN" });
    const card = cardFor(db, "q_001_01_nt"); // "Thế hệ" -> generation
    const sentence = /They're from a different/;
    expect(within(card).getByText("Thế hệ")).toBeTruthy();
    expect(within(card).queryByText(sentence)).toBeNull();

    await user.click(within(card).getByRole("button", { name: "Hint" }));
    expect(within(card).getByText(sentence)).toBeTruthy();
  });

  it("changing the kind halfway starts a new run and keeps the answers given", async () => {
    const db = createDb();
    const { user } = await start(DIALOGUE, { db, kind: "FILL_IN" });
    const card = cards()[0];
    const q = questionOf(db, card);
    await user.type(box(card), `${q.answer}{Enter}`);
    await waitFor(() => expect(db.attempts.at(-1)?.questionId).toBe(q.id));
    const fillInRun = db.sessions.at(-1)!.id;

    await user.click(kindRadio("MULTIPLE_CHOICE"));
    await waitFor(() => expect(db.sessions.at(-1)).toMatchObject({ mode: "MULTIPLE_CHOICE" }));
    await waitFor(() => expect(progress()).toBe("0 of 30 answered"));
    expect(db.attempts.some((a) => a.sessionId === fillInRun && a.questionId === q.id)).toBe(true);
  });
});

describe("S4 Quiz, multiple choice", () => {
  it("starts a run with 3 multiple-choice questions per word and an empty progress bar", async () => {
    const db = createDb();
    await start(DIALOGUE, { db, kind: "MULTIPLE_CHOICE" });
    expect(cards()).toHaveLength(30);
    expect(progress()).toBe("0 of 30 answered");
    expect(db.sessions.at(-1)).toMatchObject({ lessonId: "les_001", mode: "MULTIPLE_CHOICE", questionCount: 30 });
    for (const card of cards())
      expect(within(card).getAllByRole("button", { name: (n) => n !== "Hint" })).toHaveLength(4);
  });

  it("never shows stale questions", async () => {
    const db = createDb();
    await start(NO_TRANSCRIPT, { db, kind: "MULTIPLE_CHOICE" });
    const shown = cards().map((c) => questionOf(db, c));
    expect(shown).toHaveLength(9); // 3 fresh words x 3
    expect(shown.every((q) => !q.stale)).toBe(true);
  });

  it("marks a tapped option straight away, saves it as an attempt and moves the progress bar", async () => {
    const db = createDb();
    const { user } = await start(DIALOGUE, { db, kind: "MULTIPLE_CHOICE" });
    const card = cards()[0];
    const q = questionOf(db, card);
    await tapOption(user, db, card, true);

    expect(within(card).getByText("Correct!")).toBeTruthy();
    expect(
      within(card)
        .getAllByRole<HTMLButtonElement>("button", { name: (n) => n !== "Hint" })
        .every((b) => b.disabled),
    ).toBe(true);
    expect(progress()).toBe("1 of 30 answered");
    await waitFor(() =>
      expect(db.attempts.at(-1)).toMatchObject({ sessionId: db.sessions.at(-1)!.id, questionId: q.id, correct: true }),
    );
  });

  it("a wrong answer shows the correct answer and the example from the lesson", async () => {
    const db = createDb();
    const { user } = await start(DIALOGUE, { db, kind: "MULTIPLE_CHOICE" });
    const card = cards()[0];
    const q = questionOf(db, card);
    await tapOption(user, db, card, false);

    const word = db.lessons.flatMap((l) => l.vocab).find((v) => v.id === q.vocabId)!;
    expect(within(card).getByText(/Correct answer:/).textContent).toContain(q.answer);
    expect(within(card).getByText(/Example:/).textContent).toContain(word.exampleFromLesson!.slice(0, 20));
    await waitFor(() => expect(db.attempts.at(-1)).toMatchObject({ questionId: q.id, correct: false }));
  });

  it("shows a 💡 hint on request", async () => {
    const db = createDb();
    const { user } = await start(DIALOGUE, { db, kind: "MULTIPLE_CHOICE" });
    const card = cards()[0];
    const q = questionOf(db, card);
    const word = db.lessons.flatMap((l) => l.vocab).find((v) => v.id === q.vocabId)!;
    const firstLine = hintLines(q, word)[0];
    const hint = within(card).getByRole("button", { name: "Hint" });
    expect(hint.getAttribute("aria-expanded")).toBe("false");
    expect(within(card).queryByText(firstLine)).toBeNull();
    await user.click(hint);
    expect(hint.getAttribute("aria-expanded")).toBe("true");
    expect(within(card).getByText(firstLine)).toBeTruthy();
  });

  it("goes to the next question without gliding when motion is turned off (S4-AC4)", async () => {
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query === "(prefers-reduced-motion: reduce)",
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    // jsdom cannot scroll and has no scrollIntoView of its own.
    const scrolls: { id: string; behavior?: ScrollBehavior }[] = [];
    Element.prototype.scrollIntoView = function (this: Element, how?: boolean | ScrollIntoViewOptions) {
      scrolls.push({ id: this.id, behavior: typeof how === "object" ? how.behavior : undefined });
    };
    onTestFinished(() => {
      vi.unstubAllGlobals();
      Reflect.deleteProperty(Element.prototype, "scrollIntoView");
    });
    const db = createDb();
    const { user } = await start(DIALOGUE, { db, kind: "MULTIPLE_CHOICE" });
    const [first, second] = cards();
    scrolls.length = 0;
    await tapOption(user, db, first, true);

    const toNext = scrolls.filter((s) => s.id === second.id);
    expect(toNext).not.toHaveLength(0);
    expect(toNext.map((s) => s.behavior)).not.toContain("smooth");
  });

  it("Show mistakes shows only the questions answered wrong", async () => {
    const db = createDb();
    const { user } = await start(DIALOGUE, { db, kind: "MULTIPLE_CHOICE" });
    const [first, second, third] = cards();
    const wrongId = first.id;
    await tapOption(user, db, first, false);
    await tapOption(user, db, second, true);
    await tapOption(user, db, third, true);

    await user.click(screen.getByRole("button", { name: "Show mistakes" }));
    expect(cards().map((c) => c.id)).toEqual([wrongId]);
    await user.click(screen.getByRole("button", { name: "Show mistakes" }));
    expect(cards()).toHaveLength(30);
  });

  it("Restart starts a new run with fresh answers", async () => {
    const db = createDb();
    const { user } = await start(DIALOGUE, { db, kind: "MULTIPLE_CHOICE" });
    await tapOption(user, db, cards()[0], true);
    const firstRun = db.sessions.at(-1)!.id;

    await user.click(screen.getByRole("button", { name: "Restart" }));
    await waitFor(() => expect(db.sessions.at(-1)!.id).not.toBe(firstRun));
    await waitFor(() => expect(progress()).toBe("0 of 30 answered"));
    expect(screen.queryByText("Correct!")).toBeNull();
  });
});

describe("S4 end-of-quiz screen", () => {
  async function finish(user: User, db: MockDb, wrongTerms: string[] = []) {
    const lesson = db.lessons.find((l) => l.id === "les_003")!;
    const wrongIds = new Set(lesson.vocab.filter((v) => wrongTerms.includes(v.term)).map((v) => v.id));
    for (const card of cards()) await tapOption(user, db, card, !wrongIds.has(questionOf(db, card).vocabId));
    return screen.findByRole("heading", { name: "Quiz finished" });
  }

  it("shows the score as a percentage and as right answers out of the total after the last answer", async () => {
    const db = createDb();
    const { user } = await start(NO_TRANSCRIPT, { db, kind: "MULTIPLE_CHOICE" });
    const all = cards();
    for (const [i, card] of all.entries()) await tapOption(user, db, card, i !== 0);

    await screen.findByRole("heading", { name: "Quiz finished" });
    expect(screen.getByText("89%")).toBeTruthy();
    expect(screen.getByText("8 / 9 correct")).toBeTruthy();
    expect(cards()).toHaveLength(0);
  });

  it("lists a word answered wrong twice once, with its meaning", async () => {
    const db = createDb();
    const { user } = await start(NO_TRANSCRIPT, { db, kind: "MULTIPLE_CHOICE" });
    const word = db.lessons.find((l) => l.id === "les_003")!.vocab.find((v) => v.term !== "put off")!;
    expect(cards().filter((c) => questionOf(db, c).vocabId === word.id).length).toBeGreaterThan(1);
    await finish(user, db, [word.term]);

    const list = screen.getByRole("list", { name: "Words to study again" });
    expect(
      within(list)
        .getAllByRole("listitem")
        .map((li) => li.textContent),
    ).toEqual([`${word.term}: ${word.meaning}`]);
  });

  it("shows no list when nothing was answered wrong", async () => {
    const db = createDb();
    const { user } = await start(NO_TRANSCRIPT, { db, kind: "MULTIPLE_CHOICE" });
    await finish(user, db);
    expect(screen.getByText("100%")).toBeTruthy();
    expect(screen.queryByRole("list", { name: "Words to study again" })).toBeNull();
  });

  it("Restart starts a new run in the same kind", async () => {
    const db = createDb();
    const { user } = await start(NO_TRANSCRIPT, { db, kind: "MULTIPLE_CHOICE" });
    await finish(user, db);
    const before = db.sessions.length;

    await user.click(screen.getByRole("button", { name: "Restart" }));
    await waitFor(() => expect(db.sessions).toHaveLength(before + 1));
    expect(db.sessions.at(-1)!.mode).toBe("MULTIPLE_CHOICE");
    await waitFor(() => expect(progress()).toBe("0 of 9 answered"));
    expect(screen.queryByRole("heading", { name: "Quiz finished" })).toBeNull();
  });

  it("Review opens S6 with My mistakes chosen", async () => {
    const db = createDb();
    const { user, router } = await start(NO_TRANSCRIPT, { db, kind: "MULTIPLE_CHOICE" });
    await finish(user, db);
    await user.click(screen.getByRole("button", { name: "Review" }));
    expect(router.state.location.pathname).toBe("/review");
    expect((await screen.findByRole<HTMLInputElement>("radio", { name: /^My mistakes/ })).checked).toBe(true);
  });

  it("Review opens S6 with Everything I've studied chosen when the mistake list is empty", async () => {
    const db = createDb();
    shareWith(db, FRIEND, "les_003");
    const { user } = await start(NO_TRANSCRIPT, { db, kind: "MULTIPLE_CHOICE", as: FRIEND });
    await finish(user, db); // every answer right: nothing on the mistake list
    await user.click(screen.getByRole("button", { name: "Review" }));
    expect((await screen.findByRole<HTMLInputElement>("radio", { name: /^Everything I've studied/ })).checked).toBe(
      true,
    );
  });

  it("Back to lesson opens S3", async () => {
    const db = createDb();
    const { user, router } = await start(NO_TRANSCRIPT, { db, kind: "MULTIPLE_CHOICE" });
    await finish(user, db);
    await user.click(screen.getByRole("link", { name: "Back to lesson" }));
    await screen.findByText("Lesson page");
    expect(router.state.location.pathname).toBe("/lessons/les_003");
  });

  it("Show answers shows every question of the run, marked, with the correct answer; pressed again, hides them", async () => {
    const db = createDb();
    const { user } = await start(NO_TRANSCRIPT, { db, kind: "MULTIPLE_CHOICE" });
    const total = cards().length;
    const word = db.lessons.find((l) => l.id === "les_003")!.vocab[0];
    await finish(user, db, [word.term]);
    const show = screen.getByRole("button", { name: "Show answers" });
    expect(show.getAttribute("aria-expanded")).toBe("false");

    await user.click(show);
    expect(show.getAttribute("aria-expanded")).toBe("true");
    expect(cards()).toHaveLength(total);
    const wrong = cards().find((c) => questionOf(db, c).vocabId === word.id)!;
    expect(within(wrong).getByText(/Correct answer:/).textContent).toContain(questionOf(db, wrong).answer);
    expect(screen.getAllByText("Correct!").length).toBeGreaterThan(0);
    for (const card of cards())
      for (const b of within(card).queryAllByRole("button", { name: /^(?!Hint$)/ }))
        expect(b).toHaveProperty("disabled", true);
    expect(screen.getByRole("heading", { name: "Quiz finished" })).toBeTruthy();

    await user.click(show);
    expect(cards()).toHaveLength(0);
  });

  it("shows the answers when a numbered square is pressed", async () => {
    const db = createDb();
    const { user } = await start(NO_TRANSCRIPT, { db, kind: "MULTIPLE_CHOICE" });
    const total = cards().length;
    await finish(user, db);

    await user.click(screen.getByRole("button", { name: "Question 1, right" }));
    expect(cards()).toHaveLength(total);
    expect(screen.getByRole("button", { name: "Show answers" }).getAttribute("aria-expanded")).toBe("true");
  });

  it("moves the focus to the result", async () => {
    const db = createDb();
    const { user } = await start(NO_TRANSCRIPT, { db, kind: "MULTIPLE_CHOICE" });
    const heading = await finish(user, db);
    // The heading can be on the page a moment before it takes the focus.
    await waitFor(() => expect(document.activeElement).toBe(heading));
  });

  it("offers to send again an answer that could not be saved, once", async () => {
    const db = createDb();
    const { user } = await start(NO_TRANSCRIPT, { db, kind: "MULTIPLE_CHOICE" });
    const [last, ...rest] = [...cards()].reverse();
    for (const card of rest.reverse()) await tapOption(user, db, card, true);
    server.use(
      http.post(
        `${origin}/api/attempts`,
        () => HttpResponse.json({ message: "Offline" }, { status: HTTP_STATUS.SERVICE_UNAVAILABLE }),
        {
          once: true,
        },
      ),
    );
    await tapOption(user, db, last, true);

    await screen.findByRole("heading", { name: "Quiz finished" });
    expect(screen.getByRole("alert").textContent).toContain("1 answer was not saved");
    const before = db.attempts.length;
    const again = screen.getByRole("button", { name: "Try again" });
    await user.dblClick(again);
    await waitFor(() => expect(screen.queryByRole("status")).toBeNull()); // "Saving answers..." is gone
    expect(screen.queryByRole("alert")).toBeNull();
    expect(db.attempts.length).toBe(before + 1);
  });
});

describe("S4 Quiz on a shared lesson", () => {
  it("can still be finished when sharing is turned off during the run (S3-AC30)", async () => {
    const db = createDb();
    shareWith(db, FRIEND, "les_003");
    const { user } = await start(NO_TRANSCRIPT, { db, kind: "MULTIPLE_CHOICE", as: FRIEND });
    const total = cards().length;
    delete db.lessons.find((l) => l.id === "les_003")!.shareToken;
    onTestFinished(() => server.events.removeAllListeners());
    const askedAgain = new Promise<number>((resolve) =>
      server.events.on("response:mocked", ({ request, response }) => {
        if (request.url === `${origin}/api/lessons/les_003`) resolve(response.status);
      }),
    );

    window.dispatchEvent(new Event("visibilitychange")); // the friend comes back to the tab
    expect(await askedAgain).toBe(HTTP_STATUS.GONE);
    await act(() => new Promise((resolve) => setTimeout(resolve, 100))); // for the page to take the answer in

    expect(cards()).toHaveLength(total);
    const before = db.attempts.length;
    for (const card of cards()) await tapOption(user, db, card, true);
    expect(await screen.findByRole("heading", { name: "Quiz finished" })).toBeTruthy();
    await waitFor(() => expect(db.attempts).toHaveLength(before + total));
  });

  it("says the link no longer works for a lesson no longer shared (S3-AC22)", async () => {
    const db = createDb();
    shareWith(db, FRIEND, "les_003");
    delete db.lessons.find((l) => l.id === "les_003")!.shareToken;
    renderRoutes(routes, { url: NO_TRANSCRIPT, db, as: FRIEND });
    expect(await screen.findByRole("heading", { name: "This link no longer works" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
  });

  it("says the same when sharing was turned off after the lesson page was opened (S3-AC22)", async () => {
    const db = createDb();
    shareWith(db, FRIEND, "les_003");
    const { user } = renderRoutes(appRoutes, { url: "/lessons/les_003", db, as: FRIEND });
    const startQuiz = await screen.findByRole("link", { name: "Start quiz" });
    delete db.lessons.find((l) => l.id === "les_003")!.shareToken;
    await user.click(startQuiz);
    expect(await screen.findByRole("heading", { name: "This link no longer works" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
  });
});

describe("S4 going on with an unfinished run (Continue on S5)", () => {
  const RESUME = `${NO_TRANSCRIPT}?run=ses_003_01`; // Kim's fixture run: 9 questions, 3 answered

  it("opens the same run in its kind, with the answers already given, and starts no new run", async () => {
    const db = createDb();
    const before = db.sessions.length;
    await start(RESUME, { db });
    expect(db.sessions).toHaveLength(before);
    expect(cards()).toHaveLength(9);
    expect(progress()).toBe("3 of 9 answered");
    expect(kindRadio("MIXED").checked).toBe(true);
    const ids = db.sessions.find((s) => s.id === "ses_003_01")!.questionIds;
    expect(cards().map((c) => questionOf(db, c).id)).toEqual(ids);
    expect(screen.getAllByText("Correct!")).toHaveLength(3);
    const tapped = within(cards()[0]).getByRole("button", { name: "running late" });
    expect(tapped.getAttribute("aria-pressed")).toBe("true");
    expect((tapped as HTMLButtonElement).disabled).toBe(true);
  });

  it("an answer in the continued run goes into that run", async () => {
    const db = createDb();
    const { user } = await start(RESUME, { db });
    const open = cards().find((c) => questionOf(db, c).id === "q_003_02_ms")!;
    await tapOption(user, db, open, true);
    await waitFor(() => expect(progress()).toBe("4 of 9 answered"));
    await waitFor(() =>
      expect(db.attempts.at(-1)).toMatchObject({ sessionId: "ses_003_01", questionId: "q_003_02_ms" }),
    );
  });

  it("choosing another kind, or Restart, starts a new run and leaves the continued one", async () => {
    const db = createDb();
    const { user, router } = await start(RESUME, { db });
    const before = db.sessions.length;
    await user.click(kindRadio("MULTIPLE_CHOICE"));
    await waitFor(() => expect(db.sessions).toHaveLength(before + 1));
    expect(db.sessions.at(-1)!.mode).toBe("MULTIPLE_CHOICE");
    expect(router.state.location.search).toBe("");
    await waitFor(() => expect(progress()).toBe(`0 of ${cards().length} answered`));
  });

  it("Restart starts a new run in the continued run's kind", async () => {
    const db = createDb();
    const { user, router } = await start(RESUME, { db });
    const before = db.sessions.length;
    await user.click(screen.getByRole("button", { name: "Restart" }));
    await waitFor(() => expect(db.sessions).toHaveLength(before + 1));
    expect(db.sessions.at(-1)!.mode).toBe("MIXED");
    expect(router.state.location.search).toBe("");
    await waitFor(() => expect(progress()).toBe(`0 of ${cards().length} answered`));
    expect(screen.queryByText("Correct!")).toBeNull();
  });

  it("does not open another lesson's run under this lesson", async () => {
    renderRoutes(routes, { url: `${DIALOGUE}?run=ses_003_01`, db: createDb() });
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toMatch(/belongs to another lesson/);
    expect(cards()).toHaveLength(0);
  });

  it("a run that cannot be opened offers a new quiz", async () => {
    const db = createDb();
    const { user } = renderRoutes(routes, { url: `${NO_TRANSCRIPT}?run=ses_unknown`, db });
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toMatch(/Could not open this quiz run/);
    await user.click(within(alert).getByRole("button", { name: "Start a new quiz" }));
    await waitFor(() => expect(cards().length).toBeGreaterThan(0));
    expect(progress()).toBe(`0 of ${cards().length} answered`);
  });
});

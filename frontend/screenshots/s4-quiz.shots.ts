// S4 Quiz, on the small lesson, so a finished run stays a reasonable picture.
import { expect, test, type App } from "./helpers";

const QUIZ = "/lessons/les_003/quiz";
const SAVE_FAILS = { method: "post", path: "/api/attempts", how: "500" } as const;

async function start(app: App, ...scene: Parameters<App["open"]> extends [string, ...infer R] ? R : never) {
  await app.open(QUIZ, ...scene);
  return app.run();
}

// Answers every question of the run; the ones at these places wrongly.
async function finish(app: App, wrong: number[] = [1, 4, 7]) {
  const { questions } = await app.run();
  for (let i = 0; i < questions.length; i++) await app.answer(i, !wrong.includes(i));
  await expect(app.page.getByRole("heading", { name: "Quiz finished" })).toBeAttached();
}

async function chooseKind(app: App, kind: "Multiple choice" | "Fill-in") {
  const first = (await app.run()).sessionId;
  await app.page.getByRole("radio", { name: kind }).check();
  await expect.poll(async () => (await app.run()).sessionId).not.toBe(first);
}

const showMistakes = (app: App) => app.page.getByRole("button", { name: "Show mistakes" }).click();

test("a Mixed run just started", async ({ app }) => {
  await start(app);
  await app.shot("s4-start-mixed");
});

test("a Multiple choice run just started", async ({ app }) => {
  await start(app);
  await chooseKind(app, "Multiple choice");
  await app.shot("s4-start-multiple-choice");
});

test("a Fill-in run just started", async ({ app }) => {
  await start(app);
  await chooseKind(app, "Fill-in");
  await app.shot("s4-start-fill-in");
});

test("right and wrong answers given", async ({ app }) => {
  // Fill-in first would hide the tapped answers; Mixed has both kinds.
  const { questions } = await start(app);
  const typed = questions.findIndex((q) => !q.options?.length);
  const tapped = questions.map((q, i) => (q.options?.length ? i : -1)).filter((i) => i >= 0);
  await app.answer(tapped[0], true);
  await app.answer(tapped[1], false);
  await app.answer(typed, false);
  await expect(app.page.getByText(/^3 of \d+ answered$/)).toBeVisible();
  await app.shot("s4-answered");
});

test("a hint open", async ({ app }) => {
  await start(app);
  await app.page.getByRole("button", { name: "Hint" }).first().click();
  await app.shot("s4-hint");
});

test('"Show mistakes" with some', async ({ app }) => {
  await start(app);
  await app.answer(0, false);
  await app.answer(1, true);
  await app.answer(2, false);
  await showMistakes(app);
  await expect(app.page.getByRole("article")).toHaveCount(2);
  await app.shot("s4-mistakes");
});

test('"Show mistakes" with none', async ({ app }) => {
  await start(app);
  await app.answer(0, true);
  await showMistakes(app);
  await expect(app.page.getByText("No mistakes so far.")).toBeVisible();
  await app.shot("s4-mistakes-none");
});

test("an answer not saved, on its card", async ({ app }) => {
  await start(app, { fail: [SAVE_FAILS] });
  await app.answer(0, true);
  await expect(app.page.getByText("This answer was not saved.")).toBeVisible();
  await app.shot("s4-not-saved");
});

test("an answer not saved, at the end", async ({ app }) => {
  await start(app, { fail: [SAVE_FAILS] });
  await finish(app);
  await expect(app.page.getByText("answers were not saved")).toBeVisible();
  await app.shot("s4-end-not-saved");
});

test("the end of the quiz", async ({ app }) => {
  await start(app);
  await finish(app);
  await app.shot("s4-end");
});

test('"Show answers"', async ({ app }) => {
  await start(app);
  await finish(app);
  await app.page.getByRole("button", { name: "Show answers" }).click();
  await expect(app.page.getByRole("heading", { name: "Your answers" })).toBeVisible();
  await app.shot("s4-show-answers");
});

test("loading", async ({ app }) => {
  await app.open(QUIZ, { fail: [{ method: "post", path: "/api/lessons/:id/quiz", how: "never" }] });
  await expect(app.page.getByText("Loading questions...")).toBeVisible();
  await app.shot("s4-loading", { waiting: true });
});

test("could not start", async ({ app }) => {
  await app.open(QUIZ, { fail: [{ method: "post", path: "/api/lessons/:id/quiz", how: "500" }] });
  await expect(app.page.getByRole("alert")).toContainText("Could not start the quiz");
  await app.shot("s4-could-not-start");
});

test("a run that cannot be opened", async ({ app }) => {
  await app.open(`${QUIZ}?run=ses_gone`);
  await expect(app.page.getByRole("alert")).toContainText("Could not open this quiz run");
  await app.shot("s4-run-cannot-open");
});

test("no quiz yet", async ({ app }) => {
  await app.open("/lessons/les_002/quiz");
  await expect(app.page.getByText("This lesson has no quiz yet.")).toBeVisible();
  await app.shot("s4-no-quiz");
});

test("scrolled, with the slim bar", { tag: "@phone" }, async ({ app }) => {
  await start(app);
  await app.answer(0, true);
  await app.page
    .getByRole("article")
    .nth(4)
    .evaluate((card) => card.scrollIntoView());
  await expect(app.page.getByText(/^1 of \d+$/)).toBeInViewport();
  await app.shot("s4-slim-bar", { window: true });
});

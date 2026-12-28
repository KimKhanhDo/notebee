// S6 Review.
import { expect, test, type App } from "./helpers";

async function choices(app: App, ...scene: Parameters<App["open"]> extends [string, ...infer R] ? R : never) {
  await app.open("/review", ...scene);
  await expect(app.page.getByRole("button", { name: "Start" })).toBeVisible();
}

async function startRun(app: App) {
  await choices(app);
  await app.page.getByRole("button", { name: "Start" }).click();
  return app.run();
}

test("the choices", async ({ app }) => {
  await choices(app);
  await app.shot("s6-choices");
});

test('"Pick lessons" with some ticked', async ({ app }) => {
  await choices(app);
  await app.page.getByRole("radio", { name: "Pick lessons" }).check();
  await app.page.getByRole("checkbox", { name: "A garden for all ages" }).check();
  await expect(app.page.getByText("1 ticked")).toBeVisible();
  await app.shot("s6-pick-lessons");
});

test("nothing answered yet", async ({ app }) => {
  await choices(app, { person: "friend" });
  await expect(app.page.getByText("Answer a few questions in a lesson first.")).toBeVisible();
  await app.shot("s6-nothing-answered");
});

test("loading", async ({ app }) => {
  await app.open("/review", { fail: [{ method: "get", path: "/api/review/word-counts", how: "never" }] });
  await expect(app.heading("Review")).toBeVisible();
  await expect(app.page.getByText("Loading...")).toBeAttached();
  await app.shot("s6-loading", { waiting: true });
});

test("failed", async ({ app }) => {
  await app.open("/review", { fail: [{ method: "get", path: "/api/review/word-counts", how: "500" }] });
  await expect(app.page.getByRole("alert")).toContainText("Could not load what to review");
  await app.shot("s6-failed");
});

test("a run started", async ({ app }) => {
  await startRun(app);
  await app.shot("s6-run");
});

test("the end of a review", async ({ app }) => {
  const { questions } = await startRun(app);
  for (let i = 0; i < questions.length; i++) await app.answer(i, i % 3 !== 1);
  await expect(app.page.getByRole("heading", { name: "Quiz finished" })).toBeAttached();
  await app.shot("s6-end");
});

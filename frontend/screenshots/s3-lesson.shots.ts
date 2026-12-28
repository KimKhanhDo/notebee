// S3 Lesson, reading it.
import { expect, test, type App } from "./helpers";

const VIDEO = "/lessons/les_001"; // A garden for all ages
const AUDIO = "/lessons/les_002"; // Faces in everyday things
const NO_TRANSCRIPT = "/lessons/les_003"; // Everyday phrasal verbs

const GARDEN = "A garden for all ages";
const FACES = "Faces in everyday things";

const audioLoaded = (app: App) => expect(app.page.getByRole("slider", { name: "Position in the audio" })).toBeEnabled();

test("with video", async ({ app }) => {
  await app.open(VIDEO);
  await expect(app.heading(GARDEN)).toBeVisible();
  await app.shot("s3-video");
});

test("with audio", async ({ app }) => {
  await app.open(AUDIO, { data: ["audioReady"] });
  await audioLoaded(app);
  await app.shot("s3-audio");
});

test("without a transcript", async ({ app }) => {
  await app.open(NO_TRANSCRIPT);
  await expect(app.heading("Everyday phrasal verbs")).toBeVisible();
  await app.shot("s3-no-transcript");
});

test("no quiz yet, after it failed", async ({ app }) => {
  await app.open(AUDIO);
  await audioLoaded(app);
  await expect(app.page.getByRole("alert")).toContainText("Quiz failed");
  await app.shot("s3-quiz-failed");
});

test("creating the quiz", async ({ app }) => {
  await app.open(AUDIO, { data: ["generating"] });
  await audioLoaded(app);
  await expect(app.page.getByRole("button", { name: "Creating quiz..." })).toBeVisible();
  await app.shot("s3-creating-quiz");
});

test("making new questions", async ({ app }) => {
  await app.open(VIDEO, {
    data: ["staleWord"],
    fail: [{ method: "post", path: "/api/lessons/:id/quiz/generate", how: "never" }],
  });
  await app.page.getByRole("button", { name: "Try again" }).click();
  await expect(app.page.getByRole("status")).toContainText("Making new questions for 1 word");
  await app.shot("s3-making-questions", { waiting: true });
});

test("making new questions failed", async ({ app }) => {
  await app.open(VIDEO, { data: ["staleWord"], options: { quizFails: true, quizDelayMs: 0 } });
  await app.page.getByRole("button", { name: "Try again" }).click();
  await expect(app.page.getByRole("status")).toContainText("Could not make them");
  await app.shot("s3-questions-failed");
});

test("could not load the audio", async ({ app }) => {
  await app.open(AUDIO, { data: ["audioReady", "brokenAudio"] });
  await expect(app.page.getByText("Could not load the audio.")).toBeVisible();
  await app.shot("s3-audio-failed");
});

test("scrolled, with the jump bar", async ({ app }) => {
  await app.open(AUDIO, { data: ["audioReady"] });
  await audioLoaded(app);
  await app.page.getByRole("heading", { name: "Vocabulary" }).evaluate((h) => h.scrollIntoView());
  await expect(app.page.getByRole("navigation", { name: "Jump to, while scrolling" })).toBeVisible();
  await app.shot("s3-jump-bar", { window: true });
});

test("not the owner", async ({ app }) => {
  await app.open(VIDEO, { person: "friend" });
  await expect(app.heading(GARDEN)).toBeVisible();
  await app.shot("s3-not-owner");
});

test("not found", async ({ app }) => {
  await app.open("/lessons/les_gone");
  await expect(app.page.getByRole("alert")).toContainText("This lesson does not exist.");
  await app.shot("s3-not-found");
});

test("failed to load", async ({ app }) => {
  await app.open(VIDEO, { fail: [{ method: "get", path: "/api/lessons/:id", how: "500" }] });
  await expect(app.page.getByRole("alert")).toContainText("Could not load lesson");
  await app.shot("s3-failed");
});

test("loading", async ({ app }) => {
  await app.open(AUDIO, { fail: [{ method: "get", path: "/api/lessons/:id", how: "never" }] });
  await expect(app.page.getByText("Loading...")).toBeAttached();
  await expect(app.page.getByRole("navigation", { name: "Main" })).toBeVisible();
  await expect(app.heading(FACES)).toBeHidden();
  await app.shot("s3-loading", { waiting: true });
});

// S3 Lesson, editing it.
import { expect, test, type App } from "./helpers";

const VIDEO = "/lessons/les_001"; // A garden for all ages, READY
const FAILED = "/lessons/les_002"; // Faces in everyday things, its first quiz failed

async function edit(app: App, path = VIDEO) {
  await app.open(path);
  await app.page.getByRole("button", { name: "Edit", exact: true }).click();
  await expect(app.heading("Edit lesson")).toBeVisible();
  await expect(app.page.getByRole("checkbox", { name: "Family" })).toBeAttached();
}

const tab = (app: App, name: RegExp) => app.page.getByRole("tab", { name }).click();
const title = (app: App) => app.page.getByRole("textbox", { name: "Title" });

async function words(app: App, path = VIDEO) {
  await edit(app, path);
  await tab(app, /^Words/);
  await expect(app.page.getByRole("button", { name: "Add word" })).toBeVisible();
}

const firstWord = (app: App, action: "Edit" | "Delete") =>
  app.page
    .getByRole("button", { name: new RegExp(`^${action} `) })
    .first()
    .click();

test("lesson info", async ({ app }) => {
  await edit(app);
  await app.shot("s3-edit-info");
});

test("lesson info with a field error", async ({ app }) => {
  await edit(app);
  await title(app).fill("");
  await app.page.getByRole("button", { name: "Done" }).click();
  await expect(app.page.getByText(/title is required|add a title|enter a title/i)).toBeVisible();
  await app.shot("s3-edit-info-error");
});

test("notes", async ({ app }) => {
  await edit(app);
  await tab(app, /^Notes/);
  await expect(app.page.getByRole("textbox", { name: "Summary" })).toBeVisible();
  await app.shot("s3-edit-notes");
});

test("words of a lesson with its quiz", async ({ app }) => {
  await words(app);
  await app.shot("s3-edit-words");
});

test("words of a lesson without a quiz", async ({ app }) => {
  await words(app, FAILED);
  await app.shot("s3-edit-words-no-quiz");
});

test("a word form open", async ({ app }) => {
  await words(app);
  await firstWord(app, "Edit");
  await expect(app.page.getByRole("button", { name: "Save word" })).toBeVisible();
  await app.shot("s3-edit-word-form");
});

test('"Add word" open', async ({ app }) => {
  await words(app);
  await app.page.getByRole("button", { name: "Add word" }).click();
  await expect(app.page.getByRole("form", { name: "New word" })).toBeVisible();
  await app.shot("s3-edit-add-word");
});

test("a word's delete question", async ({ app }) => {
  await words(app);
  await firstWord(app, "Delete");
  await expect(app.page.getByRole("group", { name: /^Delete .*\?$/ })).toBeVisible();
  await app.shot("s3-edit-delete-word");
});

test('"Discard your changes?"', async ({ app }) => {
  await edit(app);
  await title(app).fill("A garden for everyone");
  await app.page.getByRole("button", { name: "Cancel" }).click();
  await expect(app.page.getByRole("alertdialog", { name: "Discard your changes?" })).toBeVisible();
  await app.shot("s3-edit-discard", { window: true });
});

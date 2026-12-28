// S2 Add lesson.
import { expect, test, type App } from "./helpers";

async function open(app: App, ...scene: Parameters<App["open"]> extends [string, ...infer R] ? R : never) {
  await app.open("/lessons/new", ...scene);
  await expect(app.heading("Add lesson")).toBeVisible();
  // The lesson info offers the existing topics once they have arrived.
  await expect(app.page.getByRole("checkbox", { name: "Family" })).toBeAttached();
}

const way = (app: App, name: string) => app.page.getByRole("tab", { name }).click();
const link = (app: App) => app.page.getByRole("textbox", { name: "Link", exact: true });
const medium = (app: App) => app.page.getByRole("radio", { name: "Medium" }).check();
const create = (app: App) => app.page.getByRole("button", { name: "Create lesson" }).click();

test("the empty form", async ({ app }) => {
  await open(app);
  await app.shot("s2-empty");
});

test("a transcript", async ({ app }) => {
  await open(app);
  await way(app, "Transcript");
  await app.page
    .getByRole("textbox", { name: "Transcript" })
    .fill("Mai: Shall we plant the tomatoes today?\nTom: Yes, before it gets too hot.");
  await app.shot("s2-transcript");
});

test("Upload PDF, empty", async ({ app }) => {
  await open(app);
  await way(app, "Upload PDF");
  await expect(app.page.getByText("Drop a PDF here")).toBeVisible();
  await app.shot("s2-pdf-empty");
});

test("Upload PDF, with a file chosen", async ({ app }) => {
  await open(app);
  await way(app, "Upload PDF");
  await app.page
    .getByLabel("PDF file")
    .setInputFiles({ name: "a-walk-in-the-park.pdf", mimeType: "application/pdf", buffer: Buffer.alloc(245_760) });
  await expect(app.page.getByText("240 KB")).toBeVisible();
  await app.shot("s2-pdf-chosen");
});

test("a word list", async ({ app }) => {
  await open(app);
  await way(app, "Word list");
  await app.page.getByRole("textbox", { name: "Words, one per line" }).fill("give up\nlook after\nrun out of");
  await app.shot("s2-word-list");
});

test('lesson info filled in, with "New topic" open', async ({ app }) => {
  await open(app);
  await link(app).fill("https://www.bbc.co.uk/learningenglish/english/features/6-minute-english");
  await medium(app);
  await app.page.getByRole("textbox", { name: "Title" }).fill("Sleeping well");
  await app.page.getByRole("textbox", { name: "Description" }).fill("Two friends talk about how to sleep better.");
  await app.page.getByRole("checkbox", { name: "Science" }).check();
  await app.page.getByRole("combobox", { name: "Series" }).fill("6 Minute English");
  await app.page.getByRole("textbox", { name: "Source" }).fill("BBC Learning English");
  await app.page.getByRole("textbox", { name: "Media link" }).fill("https://example.com/sleeping-well.mp3");
  await app.page.getByRole("button", { name: "New topic" }).click();
  await expect(app.page.getByRole("textbox", { name: "New topic" })).toBeFocused();
  await app.shot("s2-info-filled");
});

test("a link that cannot be read", async ({ app }) => {
  await open(app);
  await link(app).fill("https://example.com/unreadable");
  await medium(app);
  await create(app);
  await expect(app.page.getByRole("alert")).toContainText("Could not read this page.");
  await app.shot("s2-unreadable-link");
});

test("waiting", async ({ app }) => {
  await open(app, { fail: [{ method: "post", path: "/api/lessons", how: "never" }] });
  await link(app).fill("https://www.bbc.co.uk/learningenglish/english/features/6-minute-english");
  await medium(app);
  await create(app);
  await expect(app.heading("Making your notes...")).toBeVisible();
  await app.shot("s2-waiting", { waiting: true });
});

test("someone who may not add lessons", async ({ app }) => {
  await app.open("/lessons/new", { person: "friend" });
  await expect(app.page.getByText("Only a lesson owner can add lessons.")).toBeVisible();
  await app.shot("s2-not-allowed");
});

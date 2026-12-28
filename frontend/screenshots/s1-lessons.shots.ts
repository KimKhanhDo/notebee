// S1 Lessons. The phone keeps the filters behind a button, so it presses that first.
import { expect, test, type App } from "./helpers";

const rows = (app: App) => app.page.getByRole("list", { name: "Lesson list" });

test("the list", async ({ app }) => {
  await app.open("/lessons");
  await expect(rows(app)).toBeVisible();
  await app.shot("s1-list");
});

test("a filter drop-down open", async ({ app, isMobile }) => {
  await app.open("/lessons");
  await expect(rows(app)).toBeVisible();
  if (isMobile) await app.page.getByRole("button", { name: "Filters" }).click();
  await app.page.getByRole("button", { name: "All topics" }).click();
  await expect(app.page.getByRole("radio", { name: "Family" })).toBeVisible();
  await app.shot("s1-drop-down-open");
});

test("filters chosen", async ({ app }) => {
  await app.open("/lessons?level=MEDIUM&topic=Family");
  await expect(rows(app)).toBeVisible();
  await expect(app.page.getByText("1-1 of 1 lesson")).toBeVisible();
  await app.shot("s1-filters-chosen");
});

test("no match for a search", async ({ app }) => {
  await app.open("/lessons?q=zzzq");
  await expect(app.page.getByText("No lessons match")).toBeVisible();
  await app.shot("s1-no-match");
});

test("an empty library", async ({ app }) => {
  await app.open("/lessons", { data: ["emptyLibrary"] });
  await expect(app.page.getByText("No lessons yet.")).toBeVisible();
  await app.shot("s1-empty");
});

test("loading", async ({ app }) => {
  await app.open("/lessons", { fail: [{ method: "get", path: "/api/lessons", how: "never" }] });
  await expect(app.heading("Lessons")).toBeVisible();
  await expect(app.page.getByText("Loading...")).toBeAttached();
  await app.shot("s1-loading", { waiting: true });
});

test("failed", async ({ app }) => {
  await app.open("/lessons", { fail: [{ method: "get", path: "/api/lessons", how: "500" }] });
  await expect(app.page.getByRole("alert")).toContainText("Could not load lessons");
  await app.shot("s1-failed");
});

test("page 2 of a longer list", async ({ app }) => {
  await app.open("/lessons?page=2", { data: ["manyLessons"] });
  await expect(app.page.getByText("9-16 of 19 lessons")).toBeVisible();
  await app.shot("s1-page-2");
});

test("filters open", { tag: "@phone" }, async ({ app }) => {
  await app.open("/lessons");
  await expect(rows(app)).toBeVisible();
  await app.page.getByRole("button", { name: "Filters" }).click();
  await expect(app.page.getByRole("radio", { name: "All levels" })).toBeVisible();
  await app.shot("s1-filters-open");
});

// S5 Dashboard.
import { expect, test } from "./helpers";

const GREETING = /^Good evening/;

test("with a lesson to continue", async ({ app }) => {
  await app.open("/");
  await expect(app.page.getByRole("link", { name: "Continue" })).toBeVisible();
  await app.shot("s5-continue");
});

test("welcome back, with a streak and no mistakes", async ({ app }) => {
  await app.open("/", { data: ["welcomeBack"] });
  await expect(app.page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
  await expect(app.page.getByText("days in a row!")).toBeVisible();
  await app.shot("s5-welcome-back");
});

test("a new learner", async ({ app }) => {
  await app.open("/", { person: "friend" });
  await expect(app.page.getByRole("heading", { name: "Start here" })).toBeVisible();
  await app.shot("s5-new-learner");
});

test("loading", async ({ app }) => {
  await app.open("/", { fail: [{ method: "get", path: "/api/dashboard", how: "never" }] });
  await expect(app.heading(GREETING)).toBeVisible();
  await expect(app.page.getByText("Loading...")).toBeAttached();
  await app.shot("s5-loading", { waiting: true });
});

test("failed", async ({ app }) => {
  await app.open("/", { fail: [{ method: "get", path: "/api/dashboard", how: "500" }] });
  await expect(app.page.getByRole("alert")).toContainText("Could not load your progress");
  await app.shot("s5-failed");
});

test("what the numbers mean", async ({ app }) => {
  await app.open("/");
  await app.page.getByRole("button", { name: "What these numbers mean" }).click();
  await expect(app.page.getByText("how many questions you answered each day")).toBeVisible();
  await app.shot("s5-info-open");
});

test("the Theme card", { tag: "@phone" }, async ({ app }) => {
  await app.open("/");
  await expect(app.page.getByRole("link", { name: "Continue" })).toBeVisible();
  await app.page.getByRole("button", { name: /^Theme:/ }).click();
  await expect(app.page.getByRole("dialog", { name: "Theme" })).toBeVisible();
  await app.shot("s5-theme-card", { window: true });
});

test("the Sign out card", { tag: "@phone" }, async ({ app }) => {
  await app.open("/");
  await expect(app.page.getByRole("link", { name: "Continue" })).toBeVisible();
  await app.page.getByRole("button", { name: "Sign out" }).click();
  await expect(app.page.getByRole("alertdialog", { name: "Sign out?" })).toBeVisible();
  await app.shot("s5-sign-out-card", { window: true });
});

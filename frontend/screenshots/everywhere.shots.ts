// What every screen shares: the card for a page that broke, and the focus ring of the keyboard.
import { expect, test, type App } from "./helpers";
import type { Locator } from "@playwright/test";

const BROKEN = "Something went wrong on this page";

test("a page that broke, beside the sidebar", async ({ app }) => {
  await app.open("/", { fail: [{ method: "get", path: "/api/dashboard", how: "empty" }] });
  await expect(app.heading(BROKEN)).toBeVisible();
  await expect(app.page.getByRole("navigation", { name: "Main" })).toBeVisible();
  await app.shot("broken-page");
});

test("the whole app broke", async ({ app }) => {
  await app.open("/", { fail: [{ method: "post", path: "/api/auth/sign-in", how: "empty" }] });
  await expect(app.heading(BROKEN)).toBeVisible();
  await expect(app.page.getByRole("navigation", { name: "Main" })).toBeHidden();
  await app.shot("broken-app");
});

// Tab, as a person would, until the ring is on it: a ring given by script may not show.
// WebKit on a Mac skips links on a plain Tab, as Safari does: Option goes with it there.
async function tabTo(app: App, target: Locator) {
  await expect(target).toBeVisible();
  const webkit = app.page.context().browser()?.browserType().name() === "webkit";
  const key = webkit && process.platform === "darwin" ? "Alt+Tab" : "Tab";
  await expect(async () => {
    await app.page.keyboard.press(key);
    await expect(target).toBeFocused({ timeout: 100 });
  }).toPass({ intervals: [0], timeout: 15_000 });
}

test("keyboard focus on a button", async ({ app }) => {
  await app.open("/");
  const button = app.page.getByRole("button", { name: "What these numbers mean" });
  await tabTo(app, button);
  await app.shot("focus-button", { window: true });
});

test("keyboard focus on a link", async ({ app }) => {
  await app.open("/");
  await tabTo(app, app.page.getByRole("link", { name: "Continue" }));
  await app.shot("focus-link", { window: true });
});

test("keyboard focus on a field", async ({ app }) => {
  await app.open("/lessons");
  await expect(app.page.getByRole("list", { name: "Lesson list" })).toBeVisible();
  await tabTo(app, app.page.getByRole("searchbox", { name: "Search" }));
  await app.shot("focus-field", { window: true });
});

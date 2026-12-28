// S7 Sign in.
import { expect, test } from "./helpers";

test("signed out", async ({ app }) => {
  await app.open("/", {}, { signIn: false });
  await app.shot("s7-signed-out");
});

test("signing in", async ({ app }) => {
  await app.open("/", { fail: [{ method: "post", path: "/api/auth/sign-in", how: "never" }] });
  await expect(app.page.getByRole("button", { name: "Signing in..." })).toBeVisible();
  await app.shot("s7-signing-in", { waiting: true });
});

test("not invited", async ({ app }) => {
  await app.open("/", { person: "stranger" });
  await expect(app.page.getByRole("alert")).toContainText("invite only");
  await app.shot("s7-not-invited");
});

test("the app cannot be reached", async ({ app }) => {
  await app.open("/", { fail: [{ method: "post", path: "/api/auth/sign-in", how: "offline" }] });
  await expect(app.page.getByRole("alert")).toContainText("Could not reach the app.");
  await app.shot("s7-cannot-reach");
});

test("could not sign in", async ({ app }) => {
  await app.open("/", { fail: [{ method: "post", path: "/api/auth/sign-in", how: "500" }] });
  await expect(app.page.getByRole("alert")).toContainText("Could not sign in.");
  await app.shot("s7-could-not-sign-in");
});

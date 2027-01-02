// @vitest-environment jsdom
import { act, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { HTTP_STATUS } from "../../constants/http";
import { setThemeChoice, THEME_KEY } from "../../lib/theme";
import { createDb, FRIEND, KIM } from "../../mocks/db";
import { routes } from "../../routes";
import { origin, renderRoutes } from "../../test/render";

const KEY = "sk-ant-test-key-a1F3";
const MASKED = "sk-ant-...a1F3";
const NOT_WORKING = "This key did not work. Check that you copied all of it, then test it again.";
const NOT_CHECKED = "We could not check this key right now. Try again in a moment.";
const USAGE_URL = `${origin}/api/ai-usage`;
const KEY_URL = `${origin}/api/ai-key`;

type Options = NonNullable<Parameters<typeof renderRoutes>[1]>;

async function open(options: Options = {}) {
  const rendered = renderRoutes(routes, { url: "/settings", ...options });
  await screen.findByRole("heading", { name: "Settings", level: 1 });
  return rendered;
}

function dbWithKey() {
  const db = createDb();
  db.aiKeys[KIM] = { provider: "ANTHROPIC", maskedKey: MASKED, works: true };
  return db;
}

const findField = () => screen.findByLabelText<HTMLInputElement>("Claude API key");
const button = (name: string) => screen.getByRole<HTMLButtonElement>("button", { name });
const radio = (name: string) => screen.getByRole<HTMLInputElement>("radio", { name });
const pageText = () => document.body.textContent;
const invalid = (field: HTMLElement) => field.getAttribute("aria-invalid") === "true";

const serverDown = () =>
  HttpResponse.json({ code: "SERVER_ERROR", message: "Server is down" }, { status: HTTP_STATUS.INTERNAL_SERVER_ERROR });

// The first load of the AI key goes through, every later one fails.
function laterLoadsFail() {
  let loads = 0;
  const handler = http.get(USAGE_URL, () => (++loads > 1 ? serverDown() : undefined));
  return { handler, loads: () => loads };
}

function gate() {
  let release = () => {};
  const opened = new Promise<void>((resolve) => (release = resolve));
  return { opened, release };
}

beforeEach(() => setThemeChoice("device"));
afterEach(() => localStorage.clear());

describe("S8 Settings, AI key", () => {
  it("saves a working key on Enter and shows only its start and end (S8-AC1, S8-AC2)", async () => {
    const { user } = await open({ overrides: [laterLoadsFail().handler] });
    await user.type(await findField(), `  ${KEY}  {Enter}`);

    expect(await screen.findByText(MASKED)).toBeTruthy();
    expect(screen.getByText("Works")).toBeTruthy();
    expect(button("Remove")).toBeTruthy();
    expect(pageText()).toContain("You add lessons with your own key, with no daily limit.");
    expect(screen.queryByLabelText("Claude API key")).toBeNull();
    expect(document.body.innerHTML).not.toContain(KEY);
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("heading", { name: "AI key", level: 2 })));
  });

  it("cannot test an empty field, and tests a key once: Testing..., with the field read only", async () => {
    const check = gate();
    let checks = 0;
    const slow = http.put(KEY_URL, async () => {
      checks++;
      await check.opened;
    });
    const { user } = await open({ overrides: [slow] });
    const field = await findField();
    expect(field.maxLength).toBe(500);
    expect(button("Test key").disabled).toBe(true);
    await user.type(field, "{Enter}");

    await user.type(field, KEY);
    await user.click(button("Test key"));
    await screen.findByRole("button", { name: "Testing..." });
    expect(field.readOnly).toBe(true);
    await user.click(button("Testing..."));
    await user.type(field, "{Enter}");

    check.release();
    expect(await screen.findByText(MASKED)).toBeTruthy();
    expect(checks).toBe(1);
  });

  it("keeps a refused key in the field, with a message that goes away on typing (S8-AC1)", async () => {
    const { user, db } = await open();
    const field = await findField();
    await user.type(field, "not-a-key");
    await user.click(button("Test key"));

    expect(await screen.findByText(NOT_WORKING)).toBeTruthy();
    expect(invalid(field)).toBe(true);
    expect(field.value).toBe("not-a-key");
    await waitFor(() => expect(document.activeElement).toBe(field));
    expect(db.aiKeys[KIM]).toBeUndefined();

    await user.type(field, "x");
    expect(screen.queryByText(NOT_WORKING)).toBeNull();
    expect(invalid(field)).toBe(false);
  });

  it("says when a key could not be checked, without marking the field invalid", async () => {
    const { user, db } = await open();
    const field = await findField();
    await user.type(field, "sk-ant-unreachable");
    await user.click(button("Test key"));

    expect(await screen.findByText(NOT_CHECKED)).toBeTruthy();
    expect(screen.queryByText(NOT_WORKING)).toBeNull();
    expect(invalid(field)).toBe(false);
    expect(field.value).toBe("sk-ant-unreachable");
    await waitFor(() => expect(document.activeElement).toBe(field));
    expect(db.aiKeys[KIM]).toBeUndefined();
  });

  it("says a key does not work, and what to do, once Create quiz was refused on S3 (S8-AC7)", async () => {
    const { user, router } = await open({ db: dbWithKey(), aiKeyStopped: true });
    expect(await screen.findByText("Works")).toBeTruthy();

    await act(() => router.navigate("/lessons/les_002")); // its first quiz failed
    await user.click(await screen.findByRole("button", { name: "Create quiz" }));
    await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("Your AI key does not work any more"));
    await act(() => router.navigate("/settings"));

    expect(await screen.findByText("Does not work")).toBeTruthy();
    expect(screen.queryByText("Works")).toBeNull();
    expect(pageText()).toContain(
      "Anthropic refused this key the last time Notebee used it. It may be cancelled or out of credit. Check it at console.anthropic.com, or remove it and add a new one.",
    );
    expect(screen.getByRole("link", { name: "console.anthropic.com" }).getAttribute("href")).toBe(
      "https://console.anthropic.com",
    );
    expect(button("Remove")).toBeTruthy();
  });

  it("removes a saved key at once and shows the empty form again (S8-AC4)", async () => {
    const { user, db } = await open({ db: dbWithKey(), overrides: [laterLoadsFail().handler] });
    await screen.findByText(MASKED);
    await user.click(button("Remove"));

    const field = await findField();
    expect(field.value).toBe("");
    await waitFor(() => expect(document.activeElement).toBe(field));
    expect(screen.queryByText(MASKED)).toBeNull();
    expect(pageText()).toContain("Without a key you get 2 new lessons a day for free.");
    expect(db.aiKeys[KIM]).toBeUndefined();
  });

  it("says why a key could not be removed, and keeps it", async () => {
    const fail = http.delete(KEY_URL, serverDown);
    const { user } = await open({ db: dbWithKey(), overrides: [fail] });
    await screen.findByText(MASKED);
    await user.click(button("Remove"));

    await waitFor(() => expect(pageText()).toContain("Could not remove your key: Server is down"));
    expect(screen.getByText(MASKED)).toBeTruthy();
    await waitFor(() => expect(document.activeElement).toBe(button("Remove")));
  });

  it("keeps the saved key on screen when a later reload fails", async () => {
    const usage = laterLoadsFail();
    await open({ db: dbWithKey(), overrides: [usage.handler] });
    await screen.findByText(MASKED);

    // Coming back to the tab.
    window.dispatchEvent(new Event("visibilitychange"));
    await waitFor(() => expect(usage.loads()).toBe(2));
    await new Promise((r) => setTimeout(r, 50)); // the failure reaches the page

    expect(screen.getByText(MASKED)).toBeTruthy();
    expect(pageText()).not.toContain("Could not load your AI key");
  });

  it("waits and fails on its own: Theme and Account still work", async () => {
    const load = gate();
    const fail = http.get(
      USAGE_URL,
      async () => {
        await load.opened;
        return serverDown();
      },
      { once: true },
    );
    const { user } = await open({ overrides: [fail] });
    await user.click(await screen.findByRole("radio", { name: "Dark" }));
    expect(document.documentElement.dataset.theme).toBe("dark");
    await waitFor(() => expect(pageText()).toContain("kim@example.com"));

    load.release();
    await waitFor(() => expect(pageText()).toContain("Could not load your AI key: Server is down"));
    await user.click(radio("Light"));
    expect(document.documentElement.dataset.theme).toBe("light");
    await user.click(button("Try again"));
    expect(await findField()).toBeTruthy();
  });
});

describe("S8 Settings, Theme and Account", () => {
  it("has Same as device chosen at first, and applies and keeps another choice (S8-AC5)", async () => {
    const { user } = await open();
    const group = screen.queryByRole("radiogroup", { name: "Theme" }) ?? screen.getByRole("group", { name: "Theme" });
    expect(group.contains(radio("Same as device"))).toBe(true);
    expect(radio("Same as device").checked).toBe(true);

    await user.click(radio("Dark"));
    expect(radio("Dark").checked).toBe(true);
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(localStorage.getItem(THEME_KEY)).toBe("dark");
  });

  it("shows the Google account the learner signed in with (S8-AC6)", async () => {
    await open({ as: FRIEND });
    for (const name of ["AI key", "Theme", "Account"]) {
      expect(screen.getByRole("heading", { name, level: 2 })).toBeTruthy();
    }
    await waitFor(() => expect(pageText()).toContain("Signed in as minh@example.com with Google."));
  });
});

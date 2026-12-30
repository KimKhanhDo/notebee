// @vitest-environment jsdom
import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HTTP_STATUS } from "../../constants/http";
import { FRIEND, NEWCOMER } from "../../mocks/db";
import { routes } from "../../routes";
import { origin, renderRoutes } from "../../test/render";

const GREETING = /^Good (morning|afternoon|evening)/;

const signInButton = () => screen.findByRole("button", { name: "Sign in with Google" });

describe("S7 Sign in", () => {
  it("shows the app name and Sign in with Google, without the sidebar", async () => {
    renderRoutes(routes, { url: "/", as: null });
    expect(await signInButton()).toBeTruthy();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Notebee");
    expect(screen.queryByRole("navigation", { name: "Main" })).toBeNull();
  });

  it("opening a lesson's page while not signed in shows S7; after signing in, that lesson opens", async () => {
    const { user, router } = renderRoutes(routes, { url: "/lessons/les_001", as: null });
    await user.click(await signInButton());
    expect(await screen.findByRole("heading", { name: "A garden for all ages", level: 1 })).toBeTruthy();
    expect(router.state.location.pathname).toBe("/lessons/les_001");
  });

  it("keeps the search of the page that was opened", async () => {
    const { user, router } = renderRoutes(routes, { url: "/lessons?level=HARD", as: null });
    await user.click(await signInButton());
    await screen.findByRole("heading", { name: "Lessons", level: 1 });
    expect(router.state.location.search).toBe("?level=HARD");
  });

  it("opening the home while not signed in, then signing in, shows the dashboard", async () => {
    const { user, router } = renderRoutes(routes, { url: "/", as: null });
    await user.click(await signInButton());
    expect(await screen.findByRole("heading", { name: GREETING, level: 1 })).toBeTruthy();
    expect(router.state.location.pathname).toBe("/");
  });

  it("signs in as the account Google gives, with that person's sidebar", async () => {
    const { user } = renderRoutes(routes, { url: "/", as: null, googleAccount: FRIEND });
    await user.click(await signInButton());
    await screen.findByRole("heading", { name: GREETING, level: 1 });
    const sidebar = await screen.findByRole("navigation", { name: "Main" });
    expect(within(sidebar).getByText("Tran Minh")).toBeTruthy();
  });

  it("a new Google account joins and lands on the dashboard as a new learner, with Add lesson (S7-AC2)", async () => {
    const { user, router } = renderRoutes(routes, { url: "/", as: null, googleAccount: NEWCOMER });
    await user.click(await signInButton());
    expect(await screen.findByRole("region", { name: "Start here" })).toBeTruthy();
    const sidebar = screen.getByRole("navigation", { name: "Main" });
    expect(within(sidebar).getByRole("link", { name: "Add lesson" })).toBeTruthy();
    expect(router.state.location.pathname).toBe("/");
  });

  it("says why when Google refuses, and Try again comes back to the page that was opened (S7-AC4)", async () => {
    const refuse = http.post(
      `${origin}/api/auth/sign-in`,
      () =>
        HttpResponse.json(
          { code: "GOOGLE_SIGN_IN_FAILED", message: "Google did not accept the sign-in." },
          { status: HTTP_STATUS.UNAUTHORIZED },
        ),
      { once: true },
    );
    const { user, router } = renderRoutes(routes, { url: "/lessons", as: null, overrides: [refuse] });
    await user.click(await signInButton());
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toMatch(/^Could not sign in\. Google did not accept the sign-in\./);
    expect(router.state.location.pathname).toBe("/sign-in");
    await user.click(within(alert).getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("heading", { name: "Lessons", level: 1 })).toBeTruthy();
  });

  it("says so when the app cannot be reached, and Try again checks again", async () => {
    let down = true;
    const me = http.get(`${origin}/api/me`, () =>
      down
        ? HttpResponse.error()
        : HttpResponse.json({ code: "NOT_SIGNED_IN", message: "Sign in first." }, { status: HTTP_STATUS.UNAUTHORIZED }),
    );
    const { user } = renderRoutes(routes, { url: "/", as: null, overrides: [me] });
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toMatch(/^Could not reach the app\. Check your internet connection, then try again\./);
    down = false;
    await user.click(within(alert).getByRole("button", { name: "Try again" }));
    expect(await signInButton()).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByText("New here? Signing in with Google makes your account.")).toBeTruthy();
  });

  it("says so when signing in cannot reach the app, and Try again signs in", async () => {
    let down = true;
    const signIn = http.post(`${origin}/api/auth/sign-in`, () => (down ? HttpResponse.error() : undefined));
    const { user } = renderRoutes(routes, { url: "/", as: null, overrides: [signIn] });
    await user.click(await signInButton());
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toMatch(/^Could not reach the app\./);
    down = false;
    await user.click(within(alert).getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("heading", { name: GREETING, level: 1 })).toBeTruthy();
  });

  it("from another page, shows that the app cannot be reached without asking again", async () => {
    let calls = 0;
    const me = http.get(`${origin}/api/me`, () => {
      calls += 1;
      return HttpResponse.error();
    });
    const { router } = renderRoutes(routes, { url: "/lessons", as: null, overrides: [me] });
    expect((await screen.findByRole("alert")).textContent).toMatch(/^Could not reach the app\./);
    expect(router.state.location.pathname).toBe("/sign-in");
    expect(calls).toBe(1);
  });

  it("says what the app answered when signing in fails for another reason", async () => {
    const fail = http.post(`${origin}/api/auth/sign-in`, () =>
      HttpResponse.json({ message: "Server error" }, { status: HTTP_STATUS.INTERNAL_SERVER_ERROR }),
    );
    const { user } = renderRoutes(routes, { url: "/", as: null, overrides: [fail] });
    await user.click(await signInButton());
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toMatch(/^Could not sign in\. Server error/);
    expect(within(alert).getByRole("button", { name: "Try again" })).toBeTruthy();
  });

  it("shows Signing in... and cannot be clicked twice while signing in", async () => {
    let release = () => {};
    const slow = http.post(
      `${origin}/api/auth/sign-in`,
      () => new Promise<undefined>((r) => (release = () => r(undefined))),
    );
    const { user } = renderRoutes(routes, { url: "/", as: null, overrides: [slow] });
    await user.click(await signInButton());
    const busy = await screen.findByRole("button", { name: "Signing in..." });
    expect((busy as HTMLButtonElement).disabled).toBe(true);
    release();
    expect(await screen.findByRole("heading", { name: GREETING, level: 1 })).toBeTruthy();
  });

  it("still shows Signing in... when a translation extension has wrapped the button's words", async () => {
    let release = () => {};
    const slow = http.post(
      `${origin}/api/auth/sign-in`,
      () => new Promise<undefined>((r) => (release = () => r(undefined))),
    );
    const { user } = renderRoutes(routes, { url: "/", as: null, overrides: [slow] });
    const button = await signInButton();
    // What an extension such as TransOver does on a click: move the words into its own element.
    const walker = document.createTreeWalker(button, NodeFilter.SHOW_TEXT);
    while (walker.nextNode() && walker.currentNode.textContent !== "Sign in with Google");
    const words = walker.currentNode;
    const wrapper = document.createElement("transwrapper");
    words.parentNode!.replaceChild(wrapper, words);
    wrapper.appendChild(words);
    await user.click(button);
    expect(await screen.findByRole("button", { name: "Signing in..." })).toBeTruthy();
    release();
    expect(await screen.findByRole("heading", { name: GREETING, level: 1 })).toBeTruthy();
  });

  it("someone already signed in who opens S7 goes to the dashboard", async () => {
    const { router } = renderRoutes(routes, { url: "/sign-in" });
    expect(await screen.findByRole("heading", { name: GREETING, level: 1 })).toBeTruthy();
    expect(router.state.location.pathname).toBe("/");
  });
});

describe("a session that ends while the app is open", () => {
  it("shows S7 on the next request, and comes back to that page after signing in", async () => {
    const { user, router, db } = renderRoutes(routes, { url: "/" });
    await screen.findByRole("heading", { name: GREETING, level: 1 });
    db.signedInId = undefined;
    await user.click(within(screen.getByRole("navigation", { name: "Main" })).getByRole("link", { name: "Lessons" }));
    await user.click(await signInButton());
    expect(await screen.findByRole("heading", { name: "Lessons", level: 1 })).toBeTruthy();
    expect(router.state.location.pathname).toBe("/lessons");
  });
});

describe("Sign out", () => {
  it.each(["/", "/lessons", "/lessons/new", "/lessons/les_001", "/lessons/les_001/quiz", "/review"])(
    "from %s returns to S7",
    async (url) => {
      const { user, router, db } = renderRoutes(routes, { url });
      const sidebar = await screen.findByRole("navigation", { name: "Main" });
      await user.click(within(sidebar).getByRole("button", { name: "Sign out" }));
      expect(await signInButton()).toBeTruthy();
      expect(router.state.location.pathname).toBe("/sign-in");
      expect(db.signedInId).toBeUndefined();
    },
  );

  it("says so when signing out fails, and stays", async () => {
    const fail = http.post(`${origin}/api/auth/sign-out`, () =>
      HttpResponse.json({ message: "Server error" }, { status: HTTP_STATUS.INTERNAL_SERVER_ERROR }),
    );
    const { user, router } = renderRoutes(routes, { url: "/lessons", overrides: [fail] });
    const sidebar = await screen.findByRole("navigation", { name: "Main" });
    await user.click(within(sidebar).getByRole("button", { name: "Sign out" }));
    expect((await screen.findByRole("alert")).textContent).toMatch(/Could not sign out: Server error/);
    expect(router.state.location.pathname).toBe("/lessons");
  });

  describe("on a phone", () => {
    const onPhone = () =>
      vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === "(max-width: 47.99rem)", media: query }));
    afterEach(() => vi.unstubAllGlobals());

    it("asks Sign out? first; Cancel and Escape close the card and stay signed in", async () => {
      onPhone();
      const { user, router, db } = renderRoutes(routes, { url: "/lessons" });
      const sidebar = await screen.findByRole("navigation", { name: "Main" });
      const item = within(sidebar).getByRole("button", { name: "Sign out" });
      await user.click(item);
      const ask = screen.getByRole("alertdialog", { name: "Sign out?" });
      expect(document.activeElement).toBe(within(ask).getByRole("button", { name: "Cancel" }));
      await user.click(within(ask).getByRole("button", { name: "Cancel" }));
      expect(screen.queryByRole("alertdialog")).toBeNull();
      expect(document.activeElement).toBe(item);

      await user.click(item);
      await user.keyboard("{Escape}");
      expect(screen.queryByRole("alertdialog")).toBeNull();
      expect(router.state.location.pathname).toBe("/lessons");
      expect(db.signedInId).toBeDefined();
    });

    it("signs out from the card", async () => {
      onPhone();
      const { user, router } = renderRoutes(routes, { url: "/" });
      const sidebar = await screen.findByRole("navigation", { name: "Main" });
      await user.click(within(sidebar).getByRole("button", { name: "Sign out" }));
      const ask = screen.getByRole("alertdialog", { name: "Sign out?" });
      await user.click(within(ask).getByRole("button", { name: "Sign out" }));
      expect(await signInButton()).toBeTruthy();
      expect(router.state.location.pathname).toBe("/sign-in");
    });
  });

  it("then signing in as someone else shows only their own data", async () => {
    const { user } = renderRoutes(routes, { url: "/", googleAccount: FRIEND });
    await screen.findByText("Studied lessons");
    expect(screen.getByText("Studied lessons").nextElementSibling?.textContent).toBe("1"); // Kim's
    const sidebar = screen.getByRole("navigation", { name: "Main" });
    await user.click(within(sidebar).getByRole("button", { name: "Sign out" }));
    await user.click(await signInButton());
    await screen.findByText("Studied lessons");
    expect(screen.getByText("Studied lessons").nextElementSibling?.textContent).toBe("0"); // the friend's
    expect(within(screen.getByRole("navigation", { name: "Main" })).getByText("Tran Minh")).toBeTruthy();
  });
});

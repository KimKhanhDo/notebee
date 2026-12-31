// @vitest-environment jsdom
import { act, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { HTTP_STATUS } from "../../constants/http";
import { createDb, FRIEND } from "../../mocks/db";
import { routes } from "../../routes";
import { origin, renderRoutes } from "../../test/render";

const LINK = "/shared/share_garden";
const INVITE = "Sign in to see the lesson your friend shared with you.";

// Sharing is on for one lesson and nobody has opened its link yet.
function dbWithLink() {
  const db = createDb();
  db.lessons.find((l) => l.id === "les_001")!.shareToken = "share_garden";
  return db;
}

const lessonTitle = () => screen.findByRole("heading", { name: "A garden for all ages", level: 1 });
const signInButton = () => screen.findByRole("button", { name: "Sign in with Google" });

describe("opening a share link", () => {
  it("says on S7 why to sign in, and then opens the lesson (S7-AC6)", async () => {
    const { user, router } = renderRoutes(routes, {
      url: LINK,
      db: dbWithLink(),
      as: null,
      googleAccount: FRIEND,
    });
    const button = await signInButton();
    expect(screen.getByText(INVITE)).toBeTruthy();
    await user.click(button);
    expect(await lessonTitle()).toBeTruthy();
    expect(router.state.location.pathname).toBe("/lessons/les_001");
  });

  it("does not add that line when S7 is opened from another page", async () => {
    renderRoutes(routes, { url: "/lessons", as: null });
    await signInButton();
    expect(screen.queryByText(INVITE)).toBeNull();
  });

  it("opens the lesson, lists it under Shared with me, and Back does not return to the link", async () => {
    const { user, router } = renderRoutes(routes, { url: "/settings", db: dbWithLink(), as: FRIEND });
    await screen.findByRole("heading", { name: "Settings", level: 1 });
    await act(() => router.navigate(LINK));
    await lessonTitle();
    expect(router.state.location.pathname).toBe("/lessons/les_001");

    await act(() => router.navigate(-1));
    await waitFor(() => expect(router.state.location.pathname).toBe("/settings"));

    await act(() => router.navigate("/lessons"));
    await user.click(await screen.findByRole("radio", { name: "Shared with me" }));
    expect(await screen.findByRole("link", { name: /A garden for all ages/ })).toBeTruthy();
  });

  it("opens the owner's own lesson from the owner's link", async () => {
    const { router } = renderRoutes(routes, { url: LINK, db: dbWithLink() });
    await lessonTitle();
    expect(router.state.location.pathname).toBe("/lessons/les_001");
    expect(screen.getByRole("button", { name: "Edit" })).toBeTruthy();
  });

  it("says a link that does not work no longer works, with only a way to the dashboard (S3-AC22)", async () => {
    const { user, router } = renderRoutes(routes, { url: "/shared/no-such-token", as: FRIEND });
    expect(await screen.findByRole("heading", { name: "This link no longer works" })).toBeTruthy();
    expect(
      screen.getByText(
        "The person who shared this lesson turned the link off or deleted the lesson. Ask them if you still need it.",
      ),
    ).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
    await user.click(screen.getByRole("link", { name: "Go to dashboard" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/"));
  });

  it("says why when the server fails, and Try again opens the lesson", async () => {
    const failOnce = http.post(
      `${origin}/api/shared-lessons`,
      () => HttpResponse.json({ message: "Something broke" }, { status: HTTP_STATUS.INTERNAL_SERVER_ERROR }),
      { once: true },
    );
    const { user } = renderRoutes(routes, { url: LINK, db: dbWithLink(), as: FRIEND, overrides: [failOnce] });
    expect(await screen.findByText(/Something broke/)).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await lessonTitle()).toBeTruthy();
  });
});

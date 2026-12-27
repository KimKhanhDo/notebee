// @vitest-environment jsdom
// The sidebar on every screen (screens.md, "Sidebar"), and the way back to the dashboard from a review.
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { createDb, FRIEND } from "./mocks/db";
import { routes } from "./routes";
import { renderRoutes } from "./test/render";

// The S5 heading greets the learner by the time of day (screens.md, S5-AC9).
const GREETING = /^Good (morning|afternoon|evening)/;

const sidebar = () => screen.getByRole("navigation", { name: "Main" });
const sidebarLinks = () =>
  within(sidebar())
    .getAllByRole("link")
    .map((l) => l.textContent);

const SCREENS = [
  { url: "/", heading: GREETING },
  { url: "/lessons", heading: "Lessons" },
  { url: "/lessons/new", heading: "Add lesson" },
  { url: "/lessons/les_001", heading: "A garden for all ages" },
  { url: "/lessons/les_001/quiz", heading: "Quiz: A garden for all ages" },
  { url: "/review", heading: "Review" },
];

describe("sidebar", () => {
  it.each(SCREENS)("shows on $url with Dashboard, Lessons, Review and Add lesson", async ({ url, heading }) => {
    renderRoutes(routes, { url });
    await screen.findByRole("heading", { name: heading, level: 1 });
    await waitFor(() => expect(sidebarLinks()).toEqual(["Dashboard", "Lessons", "Review", "Add lesson"]));
  });

  it("marks the part of the app the learner is in", async () => {
    const current = () =>
      within(sidebar())
        .getAllByRole("link")
        .filter((l) => l.getAttribute("aria-current") === "page")
        .map((l) => l.textContent);
    const parts: [url: string, heading: string | RegExp, part: string][] = [
      ["/", GREETING, "Dashboard"],
      ["/lessons/les_001/quiz", "Quiz: A garden for all ages", "Lessons"],
      ["/lessons/new", "Add lesson", "Add lesson"],
    ];
    for (const [url, heading, part] of parts) {
      renderRoutes(routes, { url });
      await screen.findByRole("heading", { name: heading, level: 1 });
      await waitFor(() => expect(current()).toEqual([part]));
      cleanup();
    }
  });

  it("hides Add lesson from a person who may not add lessons", async () => {
    renderRoutes(routes, { url: "/lessons", as: FRIEND });
    await screen.findByRole("heading", { name: "Lessons", level: 1 });
    await screen.findByText(/A garden for all ages/);
    expect(sidebarLinks()).toEqual(["Dashboard", "Lessons", "Review"]);
  });

  it("takes the learner to each screen", async () => {
    const { user, router } = renderRoutes(routes, { url: "/" });
    await screen.findByRole("heading", { name: GREETING, level: 1 });
    for (const [name, path] of [
      ["Lessons", "/lessons"],
      ["Review", "/review"],
      ["Add lesson", "/lessons/new"],
      ["Dashboard", "/"],
    ]) {
      await user.click(within(sidebar()).getByRole("link", { name }));
      expect(router.state.location.pathname).toBe(path);
    }
  });
});

describe("the end of a review", () => {
  it("offers Back to dashboard, which opens the dashboard", async () => {
    const db = createDb();
    const { user, router } = renderRoutes(routes, { url: "/review", db });
    await user.click(await screen.findByRole("button", { name: "Start" }));
    await screen.findAllByRole("article");
    await user.click(
      within(screen.getByRole("group", { name: "Kind of questions" })).getByRole("radio", { name: "Multiple choice" }),
    );
    await waitFor(() => expect(db.sessions.at(-1)!.mode).toBe("MULTIPLE_CHOICE"));
    await waitFor(() => expect(screen.getAllByRole("article").length).toBe(db.sessions.at(-1)!.questionCount));
    for (const card of screen.getAllByRole("article")) {
      const q = db.questions.find((x) => `question-${x.id}` === card.id)!;
      await user.click(within(card).getByRole("button", { name: q.answer }));
    }
    await screen.findByRole("heading", { name: "Quiz finished" });
    await user.click(
      within(screen.getByRole("region", { name: "Quiz finished" })).getByRole("link", { name: "Back to dashboard" }),
    );
    expect(router.state.location.pathname).toBe("/");
    expect(await screen.findByRole("heading", { name: GREETING, level: 1 })).toBeTruthy();
  });
});

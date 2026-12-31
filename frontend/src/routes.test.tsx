// @vitest-environment jsdom
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { createDb, FRIEND } from "./mocks/db";
import { routes } from "./routes";
import { renderRoutes } from "./test/render";

const GREETING = /^Good (morning|afternoon|evening)/;

const sidebar = () => screen.getByRole("navigation", { name: "Main" });
const LINKS = ["Dashboard", "Lessons", "Review", "Add lesson", "Settings"];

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
  { url: "/settings", heading: "Settings" },
];

describe("sidebar", () => {
  it.each(SCREENS)(
    "shows on $url with Dashboard, Lessons, Review, Add lesson and Settings",
    async ({ url, heading }) => {
      renderRoutes(routes, { url });
      await screen.findByRole("heading", { name: heading, level: 1 });
      await waitFor(() => expect(sidebarLinks()).toEqual(LINKS));
    },
  );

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
      ["/settings", "Settings", "Settings"],
    ];
    for (const [url, heading, part] of parts) {
      renderRoutes(routes, { url });
      await screen.findByRole("heading", { name: heading, level: 1 });
      await waitFor(() => expect(current()).toEqual([part]));
      cleanup();
    }
  });

  it("offers Add lesson and Settings to every learner", async () => {
    renderRoutes(routes, { url: "/lessons", as: FRIEND });
    await screen.findByRole("heading", { name: "Lessons", level: 1 });
    await waitFor(() => expect(sidebarLinks()).toEqual(LINKS));
  });

  it("takes the learner to each screen", async () => {
    const { user, router } = renderRoutes(routes, { url: "/" });
    await screen.findByRole("heading", { name: GREETING, level: 1 });
    for (const [name, path] of [
      ["Lessons", "/lessons"],
      ["Review", "/review"],
      ["Add lesson", "/lessons/new"],
      ["Settings", "/settings"],
      ["Dashboard", "/"],
    ]) {
      await user.click(within(sidebar()).getByRole("link", { name }));
      expect(router.state.location.pathname).toBe(path);
    }
  });

  it("leaves the theme choice to Settings: none in the sidebar or on the dashboard", async () => {
    renderRoutes(routes, { url: "/" });
    await screen.findByRole("region", { name: "My progress" });
    expect(screen.queryByRole("radio", { name: "Dark" })).toBeNull();
    expect(screen.queryByRole("button", { name: /^Theme/ })).toBeNull();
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

// @vitest-environment jsdom
import { act, cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it, onTestFinished } from "vitest";
import { HTTP_STATUS } from "../../constants/http";
import { createDb, type MockDb } from "../../mocks/db";
import { origin, renderRoutes, server } from "../../test/render";
import { LessonsPage } from "../lessons/LessonsPage";
import { LessonDetailPage } from "./LessonDetailPage";

const routes = [
  { path: "/lessons", element: <LessonsPage /> },
  { path: "/lessons/:id", element: <LessonDetailPage /> },
];

const DIALOGUE = "/lessons/les_001";
const LESSON_REQUEST = `${origin}/api/lessons/les_001`;
const GARDEN = "A garden for all ages";
const GONE = "A garden for all ages and its notes, words and quiz will be gone for good.";
const FAILED = "Could not delete the lesson. Try again.";

type User = ReturnType<typeof renderRoutes>["user"];

const card = () => screen.getByRole("alertdialog", { name: "Delete this lesson?" });
const cardButton = (name: string) => within(card()).getByRole<HTMLButtonElement>("button", { name });
const button = (name: string) => screen.getByRole<HTMLButtonElement>("button", { name });
const lessonIn = (db: MockDb) => db.lessons.find((l) => l.id === "les_001")!;
// The dimmed layer behind the card has no role or name to find it by.
const pressOutside = (user: User) => user.click(card().previousElementSibling!);

async function openMore(user: User) {
  await user.click(await screen.findByRole("button", { name: "More" }));
}

async function askFromMore(user: User) {
  await openMore(user);
  await user.click(button("Delete lesson"));
}

// Keeps the request waiting until release() is called, then lets the mock API answer it.
function hold(method: "get" | "delete", url: string) {
  let release = () => {};
  const gate = new Promise<void>((resolve) => (release = resolve));
  const seen = { requests: 0 };
  server.use(
    http[method](url, async () => {
      seen.requests += 1;
      await gate;
    }),
  );
  return { seen, release: () => release() };
}

describe("S3 deleting a lesson", () => {
  it("deletes from More and goes to a list that never shows the lesson, not even while it loads (S3-AC25, S3-AC26)", async () => {
    const { user, router, db } = renderRoutes(routes, { url: "/lessons" });
    await user.click(await screen.findByRole("link", { name: GARDEN }));
    await askFromMore(user);

    expect(screen.getByRole("alertdialog", { description: /You cannot undo this\./ })).toBe(card());
    expect(card().textContent).toContain(GONE);
    expect(document.activeElement).toBe(cardButton("Keep lesson"));

    const deleting = hold("delete", LESSON_REQUEST);
    const list = hold("get", `${origin}/api/lessons`);
    await user.click(cardButton("Delete lesson"));
    await waitFor(() => expect(deleting.seen.requests).toBe(1));
    expect(cardButton("Deleting...").disabled).toBe(true);
    expect(cardButton("Keep lesson").disabled).toBe(true);
    await user.keyboard("{Escape}");
    await pressOutside(user);
    expect(card()).toBeTruthy();

    let askedForLesson = 0;
    server.use(
      http.get(LESSON_REQUEST, () => {
        askedForLesson += 1;
      }),
    );
    deleting.release();
    await waitFor(() => expect(list.seen.requests).toBeGreaterThan(0));
    expect(router.state.location.pathname).toBe("/lessons");
    expect(screen.queryByText(GARDEN)).toBeNull();
    expect(screen.queryByRole("alertdialog")).toBeNull();

    list.release();
    await screen.findByRole("link", { name: "Faces in everyday things" });
    expect(screen.queryByText(GARDEN)).toBeNull();
    expect(lessonIn(db).deleted).toBe(true);
    expect(askedForLesson).toBe(0);

    await act(() => router.navigate(-1));
    expect(router.state.location.pathname).toBe("/lessons");
  });

  it("asks from the end of Lesson info too; Keep lesson, Escape and a press outside send nothing and keep what was typed (S3-AC25)", async () => {
    const { user, db } = renderRoutes(routes, { url: DIALOGUE });
    await user.click(await screen.findByRole("button", { name: "Edit" }));
    const description = await screen.findByRole<HTMLTextAreaElement>("textbox", { name: /^Description/ });
    await user.type(description, " Typed just now.");
    const typed = description.value;

    const sent: string[] = [];
    onTestFinished(() => server.events.removeAllListeners());
    server.events.on("request:start", ({ request }) => {
      if (request.method !== "GET") sent.push(request.method);
    });

    const leave = [
      () => user.click(cardButton("Keep lesson")),
      () => user.keyboard("{Escape}"),
      () => pressOutside(user),
    ];
    for (const keep of leave) {
      await user.click(button("Delete lesson"));
      expect(card().textContent).toContain(GONE);
      expect(document.activeElement).toBe(cardButton("Keep lesson"));
      await keep();
      expect(screen.queryByRole("alertdialog")).toBeNull();
      expect(document.activeElement).toBe(button("Delete lesson"));
    }

    expect(screen.getByRole("heading", { level: 1, name: "Edit lesson" })).toBeTruthy();
    expect(description.value).toBe(typed);
    expect(sent).toEqual([]);
    expect(lessonIn(db).deleted).toBeUndefined();

    await user.click(screen.getByRole("tab", { name: /^Notes/ }));
    expect(screen.queryByRole("button", { name: "Delete lesson" })).toBeNull();
  });

  it("says friends will lose the lesson only while sharing is on", async () => {
    const alone = renderRoutes(routes, { url: DIALOGUE });
    await askFromMore(alone.user);
    expect(card().textContent).toContain("You cannot undo this.");
    expect(card().textContent).toContain("Your streak and learned words stay.");
    expect(card().textContent).not.toMatch(/friends/i);
    await alone.user.click(cardButton("Keep lesson"));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(document.activeElement).toBe(button("More"));
    cleanup();

    const db = createDb();
    lessonIn(db).shareToken = "share_old";
    const shared = renderRoutes(routes, { url: DIALOGUE, db });
    await askFromMore(shared.user);
    expect(card().textContent).toMatch(
      /gone for good\.\s*Friends you shared it with will lose it too\.\s*You cannot undo this\./,
    );
    expect(card().textContent).toContain("Your streak and learned words stay.");
  });

  it("keeps the card open with a message when deleting fails, and a second try works", async () => {
    const serverDown = http.delete(
      LESSON_REQUEST,
      () => HttpResponse.json({ message: "Server is down" }, { status: HTTP_STATUS.INTERNAL_SERVER_ERROR }),
      { once: true },
    );
    const { user, router, db } = renderRoutes(routes, { url: DIALOGUE, overrides: [serverDown] });
    await askFromMore(user);

    // A browser takes the focus from a disabled button, jsdom does not. This press leaves the focus
    // on "Keep lesson", so that the test sees it being given to "Delete lesson".
    fireEvent.click(cardButton("Delete lesson"));
    expect((await within(card()).findByRole("alert")).textContent).toBe(FAILED);
    expect(document.activeElement).toBe(cardButton("Delete lesson"));
    expect(cardButton("Delete lesson").disabled).toBe(false);
    expect(cardButton("Keep lesson").disabled).toBe(false);
    expect(lessonIn(db).deleted).toBeUndefined();

    const second = hold("delete", LESSON_REQUEST);
    await user.click(cardButton("Delete lesson"));
    await waitFor(() => expect(second.seen.requests).toBe(1));
    expect(screen.queryByText(FAILED)).toBeNull();

    second.release();
    await waitFor(() => expect(router.state.location.pathname).toBe("/lessons"));
    expect(lessonIn(db).deleted).toBe(true);
  });

  it("waits while the first questions are being made (S3-AC28)", async () => {
    const db = createDb();
    lessonIn(db).status = "GENERATING_QUIZ";
    const { user } = renderRoutes(routes, { url: DIALOGUE, db });
    await openMore(user);
    expect(button("Delete lesson").disabled).toBe(true);
  });
});

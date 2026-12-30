// @vitest-environment jsdom
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { delay, http, HttpResponse } from "msw";
import { File as NodeFile } from "node:buffer";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { HTTP_STATUS } from "../../constants/http";
import { createDb, FRIEND, KIM, type MockDb } from "../../mocks/db";
import { createHandlers } from "../../mocks/handlers";
import { LessonDetailPage } from "../lesson-detail/LessonDetailPage";
import { origin, renderRoutes } from "../../test/render";
import { shareWith } from "../../test/share";
import { AddLessonPage } from "./AddLessonPage";

const routes = [
  { path: "/lessons", element: <p>Lessons page</p> },
  { path: "/lessons/new", element: <AddLessonPage /> },
  { path: "/lessons/:id", element: <p>Lesson page</p> },
];

const open = (db: MockDb = createDb(), overrides = [slowCreate]) =>
  renderRoutes(routes, { url: "/lessons/new", db, overrides });
// Returning nothing lets the mock API answer.
const slowCreate = http.post(`${origin}/api/lessons`, async () => {
  await delay(100);
});
const createButton = () => screen.getByRole<HTMLButtonElement>("button", { name: "Create lesson" });
const linkField = () => screen.getByRole<HTMLInputElement>("textbox", { name: "Link" });
const LINK = "https://www.bbc.co.uk/learningenglish/english/features/the-reading-room/ep-250101";
const otherWays = (user: User) => user.click(screen.getByRole("tab", { name: "Transcript" }));
type User = ReturnType<typeof renderRoutes>["user"];

describe("S2 Add lesson, for every learner", () => {
  it("shows the form to a friend too, with only their own topics and series to pick from", async () => {
    const db = createDb();
    const shared = db.lessons.find((l) => l.id === "les_001")!; // topic Society, series Two Cups of Tea
    const own = { id: "les_minh", ownerId: FRIEND, topics: [{ id: "top_travel", name: "Travel" }] };
    db.lessons.push({ ...shared, ...own, series: "Walks with Minh", vocab: [] });
    shareWith(db, FRIEND, shared.id);
    renderRoutes(routes, { url: "/lessons/new", db, as: FRIEND });

    expect(await screen.findByRole("checkbox", { name: "Travel" })).toBeTruthy();
    expect(screen.queryByRole("checkbox", { name: "Society" })).toBeNull();
    const suggested = () => screen.queryAllByRole("option", { hidden: true }).map((o) => o.getAttribute("value"));
    await waitFor(() => expect(suggested()).toEqual(["Walks with Minh"]));
  });
});

describe("S2 Add lesson, when it is refused", () => {
  const fillTranscript = async (user: User) => {
    await fillInfo(user);
    await otherWays(user);
    await user.type(screen.getByRole("textbox", { name: "Transcript" }), "Some text.");
    await user.click(createButton());
  };

  it("says the 2 free lessons are used on the 3rd of a day, and keeps the form (S2-AC17)", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-10T01:00:00.000Z"));
    onTestFinished(() => void vi.useRealTimers());
    const db = createDb();
    const made = { userId: KIM, kind: "LESSON" as const, at: new Date().toISOString() };
    db.aiUse = [made, made];
    const before = db.lessons.length;
    const { user } = open(db);
    await fillTranscript(user);

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Could not create the lesson. You have used today's 2 free lessons. Come back tomorrow to add more.",
    );
    expect(screen.getByRole<HTMLInputElement>("textbox", { name: "Title" }).value).toBe("Faces everywhere");
    expect(screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Transcript" }).value).toBe("Some text.");
    expect(db.lessons).toHaveLength(before);
  });

  it("does not call a link unreadable when it is refused for another reason", async () => {
    const refuse = http.post(`${origin}/api/lessons`, () =>
      HttpResponse.json(
        { code: "AI_KEY_NOT_WORKING", message: "Your AI key does not work." },
        { status: HTTP_STATUS.UNPROCESSABLE_ENTITY },
      ),
    );
    const { user } = open(createDb(), [refuse]);
    await user.type(await screen.findByRole("textbox", { name: "Link" }), LINK);
    await user.click(screen.getByRole("radio", { name: "Medium" }));
    await user.click(createButton());

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Could not create the lesson. Your AI key does not work.",
    );
  });
});

describe("S2 Add lesson from a link", () => {
  it("opens on the Link field, and enables Create lesson once there is a link and a level", async () => {
    const { user } = open();
    await screen.findByRole("heading", { level: 1, name: "Add lesson" });
    expect(document.activeElement).toBe(linkField());
    expect(screen.getAllByRole("tab").every((t) => t.getAttribute("aria-selected") === "false")).toBe(true);
    expect(createButton().disabled).toBe(true);
    expect(screen.getByText("Paste a link and choose a level.")).toBeTruthy();

    await user.type(linkField(), LINK);
    expect(createButton().disabled).toBe(true);
    expect(screen.getByText("Choose a level.")).toBeTruthy();
    await user.click(screen.getByRole("radio", { name: "Medium" }));
    expect(createButton().disabled).toBe(false);
    expect(screen.getByText("Takes about a minute.")).toBeTruthy();
  });

  it("shows the waiting screen, then opens the new lesson made from the page", async () => {
    const db = createDb();
    const { user, router } = open(db);
    await user.type(await screen.findByRole("textbox", { name: "Link" }), LINK);
    await user.click(screen.getByRole("radio", { name: "Medium" }));
    await user.click(createButton());

    expect((await screen.findByRole("status")).textContent).toContain("Making your notes");
    await screen.findByText("Lesson page");
    const created = db.lessons.find((l) => l.source === LINK)!;
    expect(router.state.location.pathname).toBe(`/lessons/${created.id}`);
    expect(created).toMatchObject({
      level: "MEDIUM",
      transcriptSource: "LINK",
      title: "Faces in everyday things",
    });
  });

  it("shows the suggested topics already ticked on the new lesson, and they can be unticked", async () => {
    const db = createDb();
    const routesWithDetail = [routes[1], { path: "/lessons/:id", element: <LessonDetailPage /> }];
    const { user } = renderRoutes(routesWithDetail, { url: "/lessons/new", db });
    await user.type(await screen.findByRole("textbox", { name: "Link" }), LINK);
    await user.click(screen.getByRole("radio", { name: "Medium" }));
    await user.click(createButton());

    const edit = await screen.findByRole<HTMLButtonElement>("button", { name: "Edit" });
    await waitFor(() => expect(edit.disabled).toBe(false), { timeout: 5000 }); // the quiz is made first
    await user.click(edit);
    const science = screen.getByRole<HTMLInputElement>("checkbox", { name: "Science" });
    expect(science.checked).toBe(true);
    expect(screen.getByRole<HTMLInputElement>("checkbox", { name: "Brain" }).checked).toBe(true);
    expect(screen.getByRole<HTMLInputElement>("checkbox", { name: "Family" }).checked).toBe(false);

    await user.click(science);
    await user.click(screen.getByRole("button", { name: "Done" }));
    await waitFor(() =>
      expect(db.lessons.find((l) => l.source === LINK)!.topics.map((t) => t.name)).toEqual(["Brain"]),
    );
  }, 10000);

  it("shows a message, opens the other ways and keeps everything when the page cannot be read", async () => {
    const db = createDb();
    const before = db.lessons.length;
    const { user } = open(db, createHandlers(db, origin, { linkFails: true }));
    await user.type(await screen.findByRole("textbox", { name: "Link" }), LINK);
    await user.click(screen.getByRole("radio", { name: "Medium" }));
    await user.type(screen.getByRole("textbox", { name: "Description" }), "My sentence.");
    await user.click(createButton());

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Could not read this page. Paste the transcript or upload a PDF instead.",
    );
    expect(linkField().value).toBe(LINK);
    expect(screen.getByRole<HTMLInputElement>("radio", { name: "Medium" }).checked).toBe(true);
    expect(screen.getByDisplayValue("My sentence.")).toBeTruthy();
    expect(db.lessons.length).toBe(before);

    await otherWays(user);
    await user.type(screen.getByRole("textbox", { name: "Transcript" }), "Have you ever seen a face in a cloud?");
    expect(createButton().disabled).toBe(true);
    await user.type(screen.getByRole("textbox", { name: "Title" }), "Faces everywhere");
    expect(createButton().disabled).toBe(false);
  });
});

describe("S2 Add lesson, other ways", () => {
  it("enables Create lesson only once the title, the level and the transcript are filled in", async () => {
    const { user } = open();
    await screen.findByRole("heading", { level: 1, name: "Add lesson" });
    await otherWays(user);
    expect(createButton().disabled).toBe(true);

    await user.type(screen.getByRole("textbox", { name: "Title" }), "Faces everywhere");
    expect(createButton().disabled).toBe(true);
    await user.click(screen.getByRole("radio", { name: "Easy" }));
    expect(createButton().disabled).toBe(true);
    await user.type(screen.getByRole("textbox", { name: "Transcript" }), "Have you ever seen a face in a cloud?");
    expect(createButton().disabled).toBe(false);
  });

  it("shows a waiting screen while the notes are made, then opens the new lesson", async () => {
    const db = createDb();
    const { user, router } = open(db);
    await fillInfo(user);
    await otherWays(user);
    await user.type(screen.getByRole("textbox", { name: "Transcript" }), "Have you ever seen a face in a cloud?");
    await user.click(createButton());

    expect((await screen.findByRole("status")).textContent).toContain("Making your notes");
    await screen.findByText("Lesson page");
    const created = db.lessons.find((l) => l.title === "Faces everywhere")!;
    expect(router.state.location.pathname).toBe(`/lessons/${created.id}`);
    expect(created).toMatchObject({ level: "EASY", transcriptSource: "PASTE", topics: [{ name: "Science" }] });
  });

  it("Cancel on the waiting screen goes back to the form with everything kept, and makes no lesson", async () => {
    const db = createDb();
    const before = db.lessons.length;
    const { user, router } = open(db);
    await user.type(await screen.findByRole("textbox", { name: "Link" }), LINK);
    await user.click(screen.getByRole("radio", { name: "Medium" }));
    await user.click(createButton());

    const waiting = await screen.findByRole("status");
    await user.click(within(waiting).getByRole("button", { name: "Cancel" }));
    expect(screen.queryByText("Making your notes...")).toBeNull();
    expect(linkField().value).toBe(LINK);
    await waitFor(() => expect(document.activeElement).toBe(createButton()));
    await delay(150); // longer than the held request
    expect(router.state.location.pathname).toBe("/lessons/new");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(db.lessons).toHaveLength(before);
  });

  it("goes back to the form with everything kept when the notes cannot be made", async () => {
    const fail = http.post(`${origin}/api/lessons`, () =>
      HttpResponse.json({ message: "The AI is busy" }, { status: HTTP_STATUS.SERVICE_UNAVAILABLE }),
    );
    const { user } = open(createDb(), [fail]);
    await fillInfo(user);
    await otherWays(user);
    await user.type(screen.getByRole("textbox", { name: "Transcript" }), "Some text.");
    await user.click(createButton());

    expect((await screen.findByRole("alert")).textContent).toContain("The AI is busy");
    expect(screen.getByRole<HTMLInputElement>("textbox", { name: "Title" }).value).toBe("Faces everywhere");
    expect(screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Transcript" }).value).toBe("Some text.");
    expect(createButton().disabled).toBe(false);
  });

  it("uploads a PDF from the Upload PDF tab", async () => {
    const db = createDb();
    const { user } = open(db);
    await fillInfo(user);
    await otherWays(user);
    await user.click(screen.getByRole("tab", { name: "Upload PDF" }));
    expect(screen.queryByRole("textbox", { name: "Transcript" })).toBeNull();
    expect(createButton().disabled).toBe(true);

    // Node's File, because Node's fetch (used under jsdom) cannot send jsdom's File; a browser sends either.
    const pdf = new NodeFile(["%PDF-1.4"], "faces.pdf", { type: "application/pdf" }) as unknown as File;
    await user.upload(screen.getByLabelText("PDF file"), pdf);
    expect(screen.getByText("faces.pdf")).toBeTruthy();
    await user.click(createButton());
    await screen.findByText("Lesson page");
    expect(db.lessons.find((l) => l.title === "Faces everywhere")?.transcriptSource).toBe("PDF");
  });

  it("keeps the chosen PDF in the file picker when the notes cannot be made", async () => {
    const fail = http.post(`${origin}/api/lessons`, () =>
      HttpResponse.json({ message: "The AI is busy" }, { status: HTTP_STATUS.SERVICE_UNAVAILABLE }),
    );
    const { user } = open(createDb(), [fail]);
    await fillInfo(user);
    await otherWays(user);
    await user.click(screen.getByRole("tab", { name: "Upload PDF" }));
    const pdf = new NodeFile(["%PDF-1.4"], "faces.pdf", { type: "application/pdf" }) as unknown as File;
    await user.upload(screen.getByLabelText("PDF file"), pdf);
    await user.click(createButton());

    await screen.findByRole("alert");
    expect(screen.getByLabelText<HTMLInputElement>("PDF file").files?.[0]?.name).toBe("faces.pdf");
    expect(createButton().disabled).toBe(false);
  });

  it("offers three other ways as tabs, Transcript first; the arrow keys move between them", async () => {
    const { user } = open();
    await screen.findByRole("heading", { level: 1, name: "Add lesson" });
    const names = ["Transcript", "Upload PDF", "Word list"];
    expect(names.map((name) => screen.getByRole("tab", { name }))).toEqual(screen.getAllByRole("tab"));
    await otherWays(user);
    expect(screen.getByRole("tab", { name: "Transcript" }).getAttribute("aria-selected")).toBe("true");
    expect(screen.queryByRole("textbox", { name: "Link" })).toBeNull();

    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("tab", { name: "Upload PDF" }).getAttribute("aria-selected")).toBe("true");
    expect(document.activeElement).toBe(screen.getByRole("tab", { name: "Upload PDF" }));

    await user.click(screen.getByRole("button", { name: "Use a link instead" }));
    await waitFor(() => expect(document.activeElement).toBe(linkField()));
  });

  it("before a way is chosen, the arrow keys only move between the cards", async () => {
    const { user } = open();
    await screen.findByRole("heading", { level: 1, name: "Add lesson" });
    screen.getByRole("tab", { name: "Transcript" }).focus();
    await user.keyboard("{ArrowDown}");
    expect(document.activeElement).toBe(screen.getByRole("tab", { name: "Upload PDF" }));
    expect(screen.getAllByRole("tab").every((t) => t.getAttribute("aria-selected") === "false")).toBe(true);
    await user.keyboard("{Enter}");
    expect(screen.getByRole("tab", { name: "Upload PDF" }).getAttribute("aria-selected")).toBe("true");
  });

  it("takes only a PDF in the Upload PDF box", async () => {
    const { user } = open();
    await screen.findByRole("heading", { level: 1, name: "Add lesson" });
    await user.click(screen.getByRole("tab", { name: "Upload PDF" }));
    const photo = new NodeFile(["jpeg"], "photo.jpg", { type: "image/jpeg" }) as unknown as File;
    // A dropped file skips the picker's filter, as this does.
    fireEvent.change(screen.getByLabelText("PDF file"), { target: { files: [photo] } });
    expect((await screen.findByRole("alert")).textContent).toBe("Only a PDF can be used here.");
    expect(screen.queryByText("photo.jpg")).toBeNull();
  });

  it("says what is still missing beside the faded button", async () => {
    const { user } = open();
    await screen.findByRole("heading", { level: 1, name: "Add lesson" });
    await user.click(screen.getByRole("tab", { name: "Word list" }));
    expect(screen.getByText("Add at least one word, add a title and choose a level.")).toBeTruthy();
  });

  it("takes a word list from the Word list tab", async () => {
    const db = createDb();
    const { user } = open(db);
    await fillInfo(user);
    await otherWays(user);
    await user.click(screen.getByRole("tab", { name: "Word list" }));
    expect(createButton().disabled).toBe(true);

    await user.type(screen.getByRole("textbox", { name: "Words, one per line" }), "look forward to{enter}get along");
    await user.click(createButton());
    await screen.findByText("Lesson page");
    const created = db.lessons.find((l) => l.title === "Faces everywhere")!;
    expect(created.vocab.map((v) => v.term)).toEqual(["look forward to", "get along"]);
  });
});

async function fillInfo(user: User) {
  await user.type(await screen.findByRole("textbox", { name: "Title" }), "Faces everywhere");
  await user.click(screen.getByRole("radio", { name: "Easy" }));
  await user.click(screen.getByRole("button", { name: "New topic" }));
  await user.type(screen.getByRole("textbox", { name: "New topic" }), "Science");
  await user.click(screen.getByRole("button", { name: "Add topic" }));
  await waitFor(() => expect(screen.getByRole<HTMLInputElement>("checkbox", { name: "Science" }).checked).toBe(true));
}

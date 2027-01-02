// @vitest-environment jsdom
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { delay, http, HttpResponse } from "msw";
import { File as NodeFile } from "node:buffer";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { HTTP_STATUS } from "../../constants/http";
import { createDb, FRIEND, KIM, type MockDb } from "../../mocks/db";
import { createHandlers } from "../../mocks/handlers";
import { LessonDetailPage } from "../lesson-detail/LessonDetailPage";
import { routes as appRoutes } from "../../routes";
import { origin, renderRoutes, server } from "../../test/render";
import { shareWith } from "../../test/share";
import { AddLessonPage } from "./AddLessonPage";

const routes = [
  { path: "/lessons", element: <p>Lessons page</p> },
  { path: "/lessons/new", element: <AddLessonPage /> },
  { path: "/lessons/:id", element: <p>Lesson page</p> },
  { path: "/settings", element: <p>Settings page</p> },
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
const transcriptBox = () => screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Transcript" });
const title = (name: string) => screen.queryByRole("heading", { name });
const findTitle = (name: string) => screen.findByRole("heading", { name });
const linksTo = (name: string) => screen.getByRole("link", { name }).getAttribute("href");
const field = (name: string) => screen.getByRole<HTMLInputElement>("textbox", { name });

// Follows one of the form's links to S8.
async function toSettings(user: User, name: string) {
  await user.click(screen.getByRole("link", { name }));
  await screen.findByText("Settings page");
}

// What can be read on the page: the boxes of the other ways stay mounted while hidden.
function shown() {
  const page = document.createElement("div");
  page.innerHTML = document.body.innerHTML;
  page.querySelectorAll("[hidden]").forEach((el) => el.remove());
  return page.textContent.replace(/\s+/g, " ");
}
const waitToShow = (text: string) => waitFor(() => expect(shown()).toContain(text));

// The clock is set far from midnight, so that "today" stays the same day.
function freeLessonsUsed(db: MockDb, times: number) {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-10T01:00:00.000Z"));
  onTestFinished(() => void vi.useRealTimers());
  db.aiUse = Array.from({ length: times }, () => ({ userId: KIM, kind: "LESSON", at: new Date().toISOString() }));
}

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
  it("does not call a link unreadable when it is refused for another reason", async () => {
    const refuse = http.post(`${origin}/api/lessons`, () =>
      HttpResponse.json({ code: "AI_FAILED", message: "The AI is busy." }, { status: HTTP_STATUS.SERVICE_UNAVAILABLE }),
    );
    const { user } = open(createDb(), [refuse]);
    await user.type(await screen.findByRole("textbox", { name: "Link" }), LINK);
    await user.click(screen.getByRole("radio", { name: "Medium" }));
    await user.click(createButton());

    expect((await screen.findByRole("alert")).textContent).toBe("Could not create the lesson. The AI is busy.");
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
    await waitToShow("2 of 2 free lessons left today.");
    expect(screen.queryByText("Takes about a minute.")).toBeNull();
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

    await user.upload(screen.getByLabelText("PDF file"), pdfFile("faces.pdf"));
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
    await user.upload(screen.getByLabelText("PDF file"), pdfFile("faces.pdf"));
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

describe("S2 Add lesson, free lessons", () => {
  it("says how many are left today, while the form is still incomplete too (S2-AC16)", async () => {
    const db = createDb();
    freeLessonsUsed(db, 1);
    open(db);

    await waitToShow("1 of 2 free lessons left today.");
    expect(shown()).toContain("Paste a link and choose a level.");
    expect(linksTo("Use my own key")).toBe("/settings");
  });

  it("says an own key is used, and stops nothing after 2 free lessons or a used up budget (S2-AC16, S2-AC21)", async () => {
    const db = createDb();
    freeLessonsUsed(db, 2);
    db.aiKeys[KIM] = { provider: "ANTHROPIC", maskedKey: "sk-ant-...1234", works: true };
    const { user } = renderRoutes(routes, { url: "/lessons/new", db, budgetUsedUp: true });
    await user.type(await screen.findByRole("textbox", { name: "Link" }), LINK);
    await user.click(screen.getByRole("radio", { name: "Medium" }));

    await waitToShow("Uses your own AI key");
    expect(shown()).not.toContain("free lesson");
    expect(title("Free lessons are paused until next month")).toBeNull();
    expect(createButton().disabled).toBe(false);
  });

  it("shows the note and does not let Create lesson be pressed when none is left (S2-AC17)", async () => {
    const db = createDb();
    freeLessonsUsed(db, 2);
    const { user } = open(db);

    await findTitle("You have used today's 2 free lessons");
    expect(shown()).toContain(
      "Add your own AI key to keep adding lessons now, or come back tomorrow. Your lessons, quizzes and reviews all still work.",
    );
    expect(linksTo("Add my key")).toBe("/settings");
    expect(shown()).toContain("0 of 2 free lessons left today");

    await user.type(linkField(), LINK);
    await user.click(screen.getByRole("radio", { name: "Medium" }));
    expect(createButton().disabled).toBe(true);

    await otherWays(user);
    fireEvent.change(transcriptBox(), { target: { value: "a".repeat(62_220) } });
    expect(shown()).toContain("0 of 2 free lessons left today");
    expect(shown()).not.toContain("Shorten the text first.");
  });

  it("shows the new number when S2 is opened again after making a lesson (S2-AC16)", async () => {
    const db = createDb();
    freeLessonsUsed(db, 0);
    const { user, router } = open(db);
    await waitToShow("2 of 2 free lessons left today.");
    await user.type(linkField(), LINK);
    await user.click(screen.getByRole("radio", { name: "Medium" }));
    openInNewTab("Use my own key");
    await user.click(createButton());
    await screen.findByText("Lesson page");

    await act(() => router.navigate("/lessons/new"));
    await waitToShow("1 of 2 free lessons left today.");
    expect(linkField().value).toBe("");
    expect(shown()).not.toContain("2 of 2 free lessons left today.");
  });

  it("shows the note, not an error, when the last one was used in another tab (S2-AC17)", async () => {
    const db = createDb();
    freeLessonsUsed(db, 1);
    const before = db.lessons.length;
    const { user } = open(db);
    await fillInfo(user);
    await otherWays(user);
    await user.type(transcriptBox(), "Some text.");
    await waitToShow("1 of 2 free lessons left today.");
    db.aiUse.push({ ...db.aiUse[0] });
    await user.click(createButton());

    await findTitle("You have used today's 2 free lessons");
    await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
    expect(createButton().disabled).toBe(true);
    expect(screen.getByRole<HTMLInputElement>("textbox", { name: "Title" }).value).toBe("Faces everywhere");
    expect(transcriptBox().value).toBe("Some text.");
    expect(db.lessons).toHaveLength(before);
  });
});

describe("S2 Add lesson, refused because no free lesson is left", () => {
  // The last one is used in another tab after the form has loaded the number.
  async function pressAfterTheLastOneWasUsed(db: MockDb, overrides = [slowCreate]) {
    freeLessonsUsed(db, 1);
    const { user } = open(db, overrides);
    await user.type(await screen.findByRole("textbox", { name: "Link" }), LINK);
    await user.click(screen.getByRole("radio", { name: "Medium" }));
    await waitToShow("1 of 2 free lessons left today.");
    db.aiUse.push({ ...db.aiUse[0] });
    await user.click(createButton());
  }

  it("shows no error later, once an own key was added in another tab (S2-AC17)", async () => {
    const db = createDb();
    await pressAfterTheLastOneWasUsed(db);
    await findTitle("You have used today's 2 free lessons");

    db.aiKeys[KIM] = { provider: "ANTHROPIC", maskedKey: "sk-ant-...1234", works: true };
    fireEvent(window, new Event("visibilitychange")); // the learner comes back to this tab
    await waitToShow("Uses your own AI key");
    expect(title("You have used today's 2 free lessons")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(createButton().disabled).toBe(false);
  });

  it("still says why when the number cannot be loaded again (S2-AC17)", async () => {
    let fails = false;
    let failed = 0;
    const usage = http.get(`${origin}/api/ai-usage`, () => {
      if (!fails) return undefined; // the mock API answers
      failed += 1;
      return HttpResponse.json(
        { code: "SERVER_ERROR", message: "Something went wrong." },
        { status: HTTP_STATUS.INTERNAL_SERVER_ERROR },
      );
    });
    const create = http.post(`${origin}/api/lessons`, () => {
      fails = true;
    });
    await pressAfterTheLastOneWasUsed(createDb(), [create, usage]);

    await screen.findByRole("alert");
    await waitFor(() => expect(failed).toBe(1));
    await act(() => delay(50)); // the failed answer reaches the form
    expect(screen.getByRole("alert").textContent).toBe(
      "Could not create the lesson. You have used today's 2 free lessons. Come back tomorrow to add more.",
    );
  });
});

describe("S2 Add lesson, too many tries", () => {
  it("says so with Add my key and keeps the form, until there is an own key (S2-AC23)", async () => {
    const db = createDb();
    freeLessonsUsed(db, 0); // sets the clock
    db.aiUse = Array.from({ length: 10 }, () => ({ userId: KIM, kind: "LESSON_TRY", at: new Date().toISOString() }));
    const before = db.lessons.length;
    const { user } = open(db);
    await user.type(await screen.findByRole("textbox", { name: "Link" }), LINK);
    await user.click(screen.getByRole("radio", { name: "Medium" }));
    await user.type(field("Description"), "My sentence.");
    await user.click(createButton());

    await findTitle("You have tried too many times today");
    expect(shown()).toContain("Come back tomorrow, or add your own AI key.");
    expect(linksTo("Add my key")).toBe("/settings");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(linkField().value).toBe(LINK);
    expect(screen.getByRole<HTMLInputElement>("radio", { name: "Medium" }).checked).toBe(true);
    expect(field("Description").value).toBe("My sentence.");
    expect(createButton().disabled).toBe(false);
    expect(db.lessons).toHaveLength(before);

    db.aiKeys[KIM] = { provider: "ANTHROPIC", maskedKey: "sk-ant-...1234", works: true };
    fireEvent(window, new Event("visibilitychange")); // the learner comes back to this tab
    await waitToShow("Uses your own AI key");
    expect(title("You have tried too many times today")).toBeNull();
  });
});

describe("S2 Add lesson, how long a text can be", () => {
  it("does not let a box take more than its limit, except the transcript and the word list (S2-AC24)", async () => {
    const { user } = open();
    await user.click(await screen.findByRole("button", { name: "New topic" }));
    const series = screen.getByRole<HTMLInputElement>("combobox", { name: "Series" });

    expect({
      link: linkField().maxLength,
      title: field("Title").maxLength,
      description: field("Description").maxLength,
      topic: field("New topic").maxLength,
      series: series.maxLength,
      source: field("Source").maxLength,
      media: field("Media link").maxLength,
    }).toEqual({ link: 2000, title: 200, description: 150, topic: 50, series: 50, source: 2000, media: 2000 });

    await otherWays(user);
    expect(transcriptBox().maxLength).toBe(-1); // none
    await user.click(screen.getByRole("tab", { name: "Word list" }));
    expect(field("Words, one per line").maxLength).toBe(-1);
  });

  it("shows a red line for a word over 100 characters and stops Create lesson, but not a link (S2-AC24)", async () => {
    const LINE = /Each word or phrase can be 100 characters at most\./;
    const { user } = open();
    await fillInfo(user);
    await user.click(screen.getByRole("tab", { name: "Word list" }));
    const box = field("Words, one per line");
    fireEvent.change(box, { target: { value: `get by\n${"a".repeat(101)}` } });

    expect(screen.getByRole("textbox", { name: "Words, one per line", description: LINE })).toBe(box);
    expect(box.getAttribute("aria-invalid")).toBe("true");
    expect(createButton().disabled).toBe(true);

    await user.click(screen.getByRole("button", { name: "Use a link instead" }));
    await user.type(linkField(), LINK);
    expect(shown()).not.toMatch(LINE);
    expect(createButton().disabled).toBe(false);

    await user.click(screen.getByRole("tab", { name: "Word list" }));
    fireEvent.change(box, { target: { value: `get by\n${"a".repeat(100)}` } });
    expect(shown()).not.toMatch(LINE);
    expect(box.getAttribute("aria-invalid")).not.toBe("true");
    expect(createButton().disabled).toBe(false);
  });
});

describe("S2 Add lesson, too long with an own key", () => {
  it("shows the own key's limits, with no key to add (S2-AC18)", async () => {
    const db = createDb();
    db.aiKeys[KIM] = { provider: "ANTHROPIC", maskedKey: "sk-ant-...1234", works: true };
    const { user } = open(db);
    await fillInfo(user);
    await user.click(screen.getByRole("tab", { name: "Word list" }));
    await waitToShow("Uses your own AI key");
    const words = Array.from({ length: 501 }, (_, i) => `word ${i}`).join("\n");
    fireEvent.change(field("Words, one per line"), { target: { value: words } });

    await findTitle("This list is too long");
    expect(shown()).toContain("A lesson can hold 500 words. Take some out.");
    expect(shown()).toContain("501 of 500 words");
    expect(screen.queryByRole("link", { name: "Add my key" })).toBeNull();
    expect(createButton().disabled).toBe(true);

    await otherWays(user);
    fireEvent.change(transcriptBox(), { target: { value: "a".repeat(500_001) } });
    await findTitle("This text is too long");
    expect(shown()).toContain("A lesson can hold 500,000 characters. Use a shorter part.");
    expect(shown()).toContain("500,001 of 500,000 characters");
    expect(screen.queryByRole("link", { name: "Add my key" })).toBeNull();

    // A page has the text's note.
    await user.click(screen.getByRole("button", { name: "Use a link instead" }));
    await user.type(linkField(), "https://example.com/too-long-for-a-key");
    await user.click(createButton());
    await findTitle("This text is too long");
    expect(screen.queryByRole("link", { name: "Add my key" })).toBeNull();
    expect(createButton().disabled).toBe(true);
  });
});

describe("S2 Add lesson, refused because of the budget or the own key", () => {
  const PAUSED = "Free lessons are paused until next month";

  it("shows the paused note instead of the count, and keeps the link over a visit to Settings (S2-AC21)", async () => {
    const db = createDb();
    freeLessonsUsed(db, 2);
    const { user, router } = renderRoutes(routes, { url: "/lessons/new", db, budgetUsedUp: true });

    await findTitle(PAUSED);
    expect(shown()).toContain(
      "Notebee has used up its free AI budget for this month. Add your own AI key to keep adding lessons now. Your lessons, quizzes and reviews all still work.",
    );
    expect(linksTo("Add my key")).toBe("/settings");
    expect(shown()).toContain("No free lessons until next month");
    expect(shown()).not.toContain("free lessons left today");
    expect(shown()).not.toContain("You have used today's");
    expect(shown()).not.toContain("Paste a link and choose a level.");

    await user.type(linkField(), LINK);
    await user.click(screen.getByRole("radio", { name: "Medium" }));
    expect(createButton().disabled).toBe(true);

    await toSettings(user, "Add my key");
    await act(() => router.navigate(-1));
    expect(linkField().value).toBe(LINK);
  });

  it("shows the paused note, not an error, when the budget runs out after the form loaded (S2-AC21)", async () => {
    const db = createDb();
    const before = db.lessons.length;
    const { user } = open(db);
    await fillInfo(user);
    await otherWays(user);
    await user.type(transcriptBox(), "Some text.");
    await waitToShow("2 of 2 free lessons left today.");
    server.use(...createHandlers(db, origin, { budgetUsedUp: true }));
    await user.click(createButton());

    await findTitle(PAUSED);
    await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
    expect(createButton().disabled).toBe(true);
    expect(field("Title").value).toBe("Faces everywhere");
    expect(transcriptBox().value).toBe("Some text.");
    expect(db.lessons).toHaveLength(before);
  });

  it("says the own key stopped working, with Check my key, and keeps everything (S2-AC20)", async () => {
    const db = createDb();
    db.aiKeys[KIM] = { provider: "ANTHROPIC", maskedKey: "sk-ant-...1234", works: true };
    const before = db.lessons.length;
    const { user, router } = renderRoutes(routes, { url: "/lessons/new", db, aiKeyStopped: true });
    await user.type(await screen.findByRole("textbox", { name: "Link" }), LINK);
    await user.click(screen.getByRole("radio", { name: "Medium" }));
    await user.click(createButton());

    const note = await screen.findByRole("alert");
    expect(note.textContent).toContain("Your AI key does not work any more");
    expect(note.textContent).toContain(
      'No lesson was made. Check your key in Settings, then press "Create lesson" again.',
    );
    expect(within(note).getByRole("link", { name: "Check my key" }).getAttribute("href")).toBe("/settings");
    expect(linkField().value).toBe(LINK);
    expect(createButton().disabled).toBe(false);
    expect(db.lessons).toHaveLength(before);

    await toSettings(user, "Check my key");
    await act(() => router.navigate(-1));
    expect(linkField().value).toBe(LINK);
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("S2 Add lesson, going to Settings and back", () => {
  it("keeps everything typed, by Back or by opening the form again, until Cancel (S2-AC22)", async () => {
    const { user, router } = open();
    fireEvent.change(await screen.findByRole("textbox", { name: "Link" }), { target: { value: LINK } });
    await fillInfo(user); // title, level and a new topic
    fireEvent.change(field("New topic"), { target: { value: "Half typ" } }); // not added yet
    fireEvent.change(field("Description"), { target: { value: "My sentence." } });
    fireEvent.change(screen.getByRole("combobox", { name: "Series" }), { target: { value: "My series" } });
    fireEvent.change(field("Source"), { target: { value: "BBC Learning English" } });
    fireEvent.change(field("Media link"), { target: { value: "https://example.com/faces.mp3" } });
    await otherWays(user);
    fireEvent.change(transcriptBox(), { target: { value: "Some text." } });
    await user.click(screen.getByRole("tab", { name: "Upload PDF" }));
    await user.upload(screen.getByLabelText("PDF file"), pdfFile("faces.pdf"));
    await user.click(screen.getByRole("tab", { name: "Word list" }));
    fireEvent.change(field("Words, one per line"), { target: { value: "get along" } });
    await waitToShow("2 of 2 free lessons left today.");

    // A visit to Settings can be long: the learner may go and make a key first.
    vi.useFakeTimers({ shouldAdvanceTime: true });
    onTestFinished(() => void vi.useRealTimers());
    await toSettings(user, "Use my own key");
    await act(() => vi.advanceTimersByTimeAsync(30 * 60 * 1000));
    vi.useRealTimers();
    await act(() => router.navigate(-1));

    await screen.findByRole("heading", { level: 1, name: "Add lesson" });
    await user.click(screen.getByRole("tab", { name: "Word list" }));
    expect(field("Words, one per line").value).toBe("get along");
    await otherWays(user);
    expect(transcriptBox().value).toBe("Some text.");
    await user.click(screen.getByRole("tab", { name: "Upload PDF" }));
    expect(shown()).toContain("faces.pdf");
    expect(createButton().disabled).toBe(false);
    expect(field("Title").value).toBe("Faces everywhere");
    expect(screen.getByRole<HTMLInputElement>("radio", { name: "Easy" }).checked).toBe(true);
    expect(screen.getByRole<HTMLInputElement>("checkbox", { name: "Science" }).checked).toBe(true);
    expect(field("New topic").value).toBe("Half typ");
    await user.click(screen.getByRole("button", { name: "Use a link instead" }));
    expect(linkField().value).toBe(LINK);
    expect(field("Description").value).toBe("My sentence.");
    expect(screen.getByRole<HTMLInputElement>("combobox", { name: "Series" }).value).toBe("My series");
    expect(field("Source").value).toBe("BBC Learning English");
    expect(field("Media link").value).toBe("https://example.com/faces.mp3");

    await toSettings(user, "Use my own key");
    await act(() => router.navigate("/lessons/new"));
    expect(linkField().value).toBe(LINK);

    openInNewTab("Use my own key"); // the form stays here, so Cancel has something to drop
    await user.click(screen.getByRole("link", { name: "Cancel" }));
    await screen.findByText("Lessons page");
    await act(() => router.navigate("/lessons/new"));
    expect(linkField().value).toBe("");
    expect(screen.getByRole<HTMLInputElement>("radio", { name: "Easy" }).checked).toBe(false);
  });

  it("shows none of it to the next person who signs in (S2-AC22)", async () => {
    const { user, router } = renderRoutes(appRoutes, { url: "/lessons/new", googleAccount: FRIEND });
    await user.type(await screen.findByRole("textbox", { name: "Link" }), LINK);
    await user.click(await screen.findByRole("link", { name: "Use my own key" }));
    await screen.findByRole("heading", { level: 1, name: "Settings" });
    await act(() => router.navigate(-1));
    expect((await screen.findByRole<HTMLInputElement>("textbox", { name: "Link" })).value).toBe(LINK);

    await user.click(await screen.findByRole("link", { name: "Use my own key" }));
    await screen.findByRole("heading", { level: 1, name: "Settings" });
    await user.click(screen.getByRole("button", { name: "Sign out" }));
    await user.click(await screen.findByRole("button", { name: "Sign in with Google" }));
    await screen.findByRole("navigation", { name: "Main" });
    await act(() => router.navigate("/lessons/new"));

    expect((await screen.findByRole<HTMLInputElement>("textbox", { name: "Link" })).value).toBe("");
  });
});

describe("S2 Add lesson, too long for a free lesson", () => {
  it("says a pasted text is too long straight away, until it is short enough (S2-AC18)", async () => {
    const { user } = open();
    await screen.findByRole("heading", { level: 1, name: "Add lesson" });
    await otherWays(user);
    fireEvent.change(transcriptBox(), { target: { value: "a".repeat(62_220) } });

    await findTitle("This text is too long for a free lesson");
    expect(shown()).toContain(
      "A free lesson can hold 50,000 characters, about 1 hour of speech. Paste a shorter part, or add your own AI key to use all of it.",
    );
    expect(linksTo("Add my key")).toBe("/settings");
    expect(shown()).toContain("62,220 of 50,000 characters");
    expect(shown()).toContain("Shorten the text first.");
    await fillInfo(user);
    expect(createButton().disabled).toBe(true);

    fireEvent.change(transcriptBox(), { target: { value: "Some text." } });
    expect(title("This text is too long for a free lesson")).toBeNull();
    expect(shown()).not.toContain("of 50,000 characters");
    expect(createButton().disabled).toBe(false);
  });

  it("says a word list is too long straight away, until it is short enough (S2-AC18)", async () => {
    const { user } = open();
    await fillInfo(user);
    await user.click(screen.getByRole("tab", { name: "Word list" }));
    const box = screen.getByRole("textbox", { name: "Words, one per line" });
    const list = (count: number) => Array.from({ length: count }, (_, i) => `word ${i}`).join("\n");
    fireEvent.change(box, { target: { value: list(64) } });

    await findTitle("This list is too long for a free lesson");
    expect(shown()).toContain(
      "A free lesson can hold 50 words. Take some out, or add your own AI key to use them all.",
    );
    expect(linksTo("Add my key")).toBe("/settings");
    expect(shown()).toContain("64 of 50 words");
    expect(shown()).toContain("Shorten the list first.");
    expect(createButton().disabled).toBe(true);

    fireEvent.change(box, { target: { value: list(50) } });
    expect(title("This list is too long for a free lesson")).toBeNull();
    expect(shown()).not.toContain("of 50 words");
    expect(createButton().disabled).toBe(false);
  });

  it("keeps a too long page's note over a visit to Settings, until the link changes (S2-AC18, S2-AC22)", async () => {
    const db = createDb();
    const before = db.lessons.length;
    const { user, router } = open(db);
    const longPage = "https://www.bbc.co.uk/learningenglish/too-long";
    await user.type(await screen.findByRole("textbox", { name: "Link" }), longPage);
    await user.click(screen.getByRole("radio", { name: "Medium" }));
    await user.type(screen.getByRole("textbox", { name: "Description" }), "My sentence.");
    expect(title("This page is too long for a free lesson")).toBeNull();
    await user.click(createButton());

    await findTitle("This page is too long for a free lesson");
    expect(shown()).toContain(
      "A free lesson can hold 50,000 characters, about 1 hour of speech. Paste just the part you want as a transcript, or add your own AI key to use the whole page.",
    );
    expect(linksTo("Add my key")).toBe("/settings");
    expect(shown()).toContain("Use a shorter page first.");
    expect(createButton().disabled).toBe(true);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(linkField().value).toBe(longPage);
    expect(screen.getByRole<HTMLInputElement>("radio", { name: "Medium" }).checked).toBe(true);
    expect(screen.getByDisplayValue("My sentence.")).toBeTruthy();
    expect(db.lessons).toHaveLength(before);

    await toSettings(user, "Add my key");
    await act(() => router.navigate(-1));
    await findTitle("This page is too long for a free lesson");
    expect(linkField().value).toBe(longPage);
    expect(createButton().disabled).toBe(true);

    await user.type(linkField(), "-part-2");
    expect(title("This page is too long for a free lesson")).toBeNull();
    expect(createButton().disabled).toBe(false);
  });

  it("says a PDF is too long after Create lesson, until another file is chosen (S2-AC18)", async () => {
    // The mock cannot tell from a PDF's name here: under jsdom it arrives without one.
    const refuse = http.post(`${origin}/api/lessons`, () =>
      HttpResponse.json(
        { code: "TEXT_TOO_LONG", message: "The text is over 50,000 characters." },
        { status: HTTP_STATUS.CONTENT_TOO_LARGE },
      ),
    );
    const { user } = open(createDb(), [refuse]);
    await fillInfo(user);
    await user.click(screen.getByRole("tab", { name: "Upload PDF" }));
    await user.upload(screen.getByLabelText("PDF file"), pdfFile("long.pdf"));
    expect(title("This PDF is too long for a free lesson")).toBeNull();
    await user.click(createButton());

    await findTitle("This PDF is too long for a free lesson");
    expect(shown()).toContain(
      "A free lesson can hold 50,000 characters, about 1 hour of speech. Choose a shorter PDF, or add your own AI key to use all of it.",
    );
    expect(linksTo("Add my key")).toBe("/settings");
    expect(shown()).toContain("Choose a shorter PDF first.");
    expect(shown()).toContain("long.pdf");
    expect(createButton().disabled).toBe(true);
    expect(screen.queryByRole("alert")).toBeNull();

    await user.click(screen.getByRole("button", { name: "Remove" }));
    await user.upload(screen.getByLabelText("PDF file"), pdfFile("short.pdf"));
    expect(title("This PDF is too long for a free lesson")).toBeNull();
    expect(createButton().disabled).toBe(false);
  });

  it("says a PDF over 10 MB is too big as soon as it is chosen, with no key to add (S2-AC19)", async () => {
    const { user } = open();
    await screen.findByRole("heading", { level: 1, name: "Add lesson" });
    await user.click(screen.getByRole("tab", { name: "Upload PDF" }));
    await user.upload(screen.getByLabelText("PDF file"), pdfFile("big.pdf", 10 * 1024 * 1024 + 1));

    await findTitle("This PDF is too big");
    expect(shown()).toContain("A PDF can be 10 MB at most. Choose a smaller file, or paste the text as a transcript.");
    expect(screen.queryByRole("link", { name: "Add my key" })).toBeNull();
    expect(shown()).toContain("Choose a smaller PDF first.");
    expect(shown()).toContain("big.pdf");
    await fillInfo(user);
    expect(createButton().disabled).toBe(true);

    await user.click(screen.getByRole("button", { name: "Remove" }));
    await user.upload(screen.getByLabelText("PDF file"), pdfFile("small.pdf"));
    expect(title("This PDF is too big")).toBeNull();
    expect(createButton().disabled).toBe(false);
  });

  it("works as before when the free lessons cannot be loaded, and the server refuses a long list", async () => {
    const noUsage = http.get(`${origin}/api/ai-usage`, () =>
      HttpResponse.json(
        { code: "SERVER_ERROR", message: "Something went wrong." },
        { status: HTTP_STATUS.INTERNAL_SERVER_ERROR },
      ),
    );
    const db = createDb();
    const before = db.lessons.length;
    const { user } = open(db, [noUsage]);
    await fillInfo(user);
    await user.click(screen.getByRole("tab", { name: "Word list" }));
    const words = Array.from({ length: 51 }, (_, i) => `word ${i}`).join("\n");
    fireEvent.change(screen.getByRole("textbox", { name: "Words, one per line" }), { target: { value: words } });
    expect(shown()).toContain("Takes about a minute.");
    await user.click(createButton());

    await findTitle("This list is too long for a free lesson");
    expect(createButton().disabled).toBe(true);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(db.lessons).toHaveLength(before);
  });
});

// jsdom cannot open a new tab, so the click is stopped after the app has seen it.
function openInNewTab(name: string) {
  document.addEventListener("click", (e) => e.preventDefault(), { once: true });
  fireEvent.click(screen.getByRole("link", { name }), { ctrlKey: true });
}

// Node's File, because Node's fetch (used under jsdom) cannot send jsdom's File; a browser sends either.
function pdfFile(name: string, bytes = 8): File {
  return new NodeFile([new Uint8Array(bytes)], name, { type: "application/pdf" }) as unknown as File;
}

async function fillInfo(user: User) {
  await user.type(await screen.findByRole("textbox", { name: "Title" }), "Faces everywhere");
  await user.click(screen.getByRole("radio", { name: "Easy" }));
  await user.click(screen.getByRole("button", { name: "New topic" }));
  await user.type(screen.getByRole("textbox", { name: "New topic" }), "Science");
  await user.click(screen.getByRole("button", { name: "Add topic" }));
  await waitFor(() => expect(screen.getByRole<HTMLInputElement>("checkbox", { name: "Science" }).checked).toBe(true));
}

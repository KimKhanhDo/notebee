// @vitest-environment jsdom
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { delay, http, HttpResponse, type RequestHandler } from "msw";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { HTTP_STATUS } from "../../constants/http";
import { createDb, KIM, type MockDb } from "../../mocks/db";
import { createHandlers } from "../../mocks/handlers";
import { origin, renderRoutes, server } from "../../test/render";
import { addWords } from "../../test/words";
import { AddLessonPage } from "../lesson-form/AddLessonPage";
import { LessonDetailPage } from "./LessonDetailPage";

const routes = [
  { path: "/lessons/new", element: <AddLessonPage /> },
  { path: "/lessons/:id", element: <LessonDetailPage /> },
  { path: "/lessons/:id/quiz", element: <p>Quiz page</p> },
  { path: "/settings", element: <p>Settings page</p> },
];

const DIALOGUE = "/lessons/les_001"; // READY, every word has questions
const READING = "/lessons/les_002"; // FAILED, no questions
const NO_TRANSCRIPT = "/lessons/les_003"; // READY, "put off" has stale questions
const GENERATING = { timeout: 3000 }; // the mock AI call takes 1.2 s

type User = ReturnType<typeof renderRoutes>["user"];

async function openEdit(url: string, db: MockDb = createDb(), overrides: RequestHandler[] = []) {
  const r = renderRoutes(routes, { url, db, overrides });
  await r.user.click(await screen.findByRole("button", { name: "Edit" }));
  await screen.findByRole("heading", { level: 1, name: "Edit lesson" });
  return r;
}

const openTab = (user: User, name: RegExp) => user.click(screen.getByRole("tab", { name }));
const field = (name: string | RegExp) => screen.getByRole<HTMLInputElement>("textbox", { name });
const done = (user: User) => user.click(screen.getByRole("button", { name: "Done" }));
const readMode = (title: string) => screen.findByRole("heading", { level: 1, name: title });
const row = (term: string) => screen.getByRole("rowheader", { name: new RegExp(`^${term}`) }).closest("tr")!;
const lessonIn = (db: MockDb, id: string) => db.lessons.find((l) => l.id === id)!;
const freshQuestions = (db: MockDb, vocabId: string) => db.questions.filter((q) => q.vocabId === vocabId && !q.stale);
const linksTo = async (name: string) => (await screen.findByRole("link", { name })).getAttribute("href");
const tryAgain = () => screen.queryByRole("button", { name: "Try again" });

function dbWithOwnKey(works: boolean) {
  const db = createDb();
  db.aiKeys[KIM] = { provider: "ANTHROPIC", maskedKey: "sk-ant-...1234", works };
  return db;
}

async function editWord(user: User, term: string, meaning: string) {
  await openTab(user, /^Words/);
  await user.click(screen.getByRole("button", { name: `Edit ${term}` }));
  const form = screen.getByRole("form", { name: `Edit ${term}` });
  const box = within(form).getByRole("textbox", { name: "Meaning" });
  await user.clear(box);
  await user.type(box, meaning);
  await user.click(within(form).getByRole("button", { name: "Save word" }));
  await waitFor(() => expect(screen.queryByRole("form", { name: `Edit ${term}` })).toBeNull());
}

describe("S3 edit mode: lesson info", () => {
  it("Cancel with nothing changed but a half-typed topic leaves edit mode straight away (S3-AC16)", async () => {
    const { user } = await openEdit(DIALOGUE);
    await user.click(screen.getByRole("button", { name: "New topic" }));
    await user.type(field("New topic"), "Half typ");
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await readMode("A garden for all ages");
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("Cancel after a change asks first; Keep editing keeps it, Discard drops it unsaved (S3-AC16)", async () => {
    const db = createDb();
    const before = lessonIn(db, "les_001").updatedAt;
    const { user } = await openEdit(DIALOGUE, db);
    await user.clear(field("Title"));
    await user.type(field("Title"), "Old and young together");

    await user.click(screen.getByRole("button", { name: "Cancel" }));
    const ask = screen.getByRole("alertdialog", { name: "Discard your changes?" });
    expect(ask.textContent).toContain("Changes to Lesson info and Notes will be lost.");
    expect(document.activeElement).toBe(within(ask).getByRole("button", { name: "Keep editing" }));
    await user.click(within(ask).getByRole("button", { name: "Keep editing" }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(field("Title").value).toBe("Old and young together");

    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Cancel" }));

    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await user.click(screen.getByRole("button", { name: "Discard" }));
    await readMode("A garden for all ages");
    expect(lessonIn(db, "les_001").updatedAt).toBe(before);
  });

  it("Cancel with lesson info changed and a word form open names both", async () => {
    const { user } = await openEdit(DIALOGUE);
    await user.type(field("Title"), "!");
    await openTab(user, /^Words/);
    await user.click(screen.getByRole("button", { name: "Edit generation" }));
    await user.click(screen.getAllByRole("button", { name: "Cancel" })[0]);
    const ask = screen.getByRole("alertdialog", { name: "Discard your changes?" });
    expect(ask.textContent).toContain("Changes to Lesson info, Notes and the word you are editing will be lost.");
  });

  it("Cancel waits while a word is being saved, so its new questions are made (S3-AC16)", async () => {
    const db = createDb();
    let release = () => {};
    const gate = new Promise<void>((resolve) => (release = resolve));
    // Returning nothing lets the mock API answer.
    const slow = http.patch(`${origin}/api/vocab/:id`, async () => {
      await gate;
    });
    const { user } = await openEdit(DIALOGUE, db, [slow]);
    await openTab(user, /^Words/);
    await user.click(screen.getByRole("button", { name: "Edit fill a void" }));
    const form = screen.getByRole("form", { name: "Edit fill a void" });
    const box = within(form).getByRole("textbox", { name: "Meaning" });
    await user.clear(box);
    await user.type(box, "lấp chỗ trống");
    await user.click(within(form).getByRole("button", { name: "Save word" }));
    const cancel = () => screen.getAllByRole<HTMLButtonElement>("button", { name: "Cancel" })[0];
    await waitFor(() => expect(cancel().disabled).toBe(true));
    release();
    await waitFor(() => expect(screen.queryByRole("form", { name: "Edit fill a void" })).toBeNull());
    expect(cancel().disabled).toBe(false);
    await user.click(cancel());
    await readMode("A garden for all ages");
    const word = lessonIn(db, "les_001").vocab.find((v) => v.term === "fill a void")!;
    await waitFor(() => expect(freshQuestions(db, word.id).length).toBeGreaterThan(0), GENERATING);
  });

  it("Cancel keeps a word saved in edit mode, and makes its new questions like Done (S3-AC16)", async () => {
    const db = createDb();
    const { user } = await openEdit(DIALOGUE, db);
    await editWord(user, "fill a void", "lấp chỗ trống");
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await readMode("A garden for all ages");
    const word = lessonIn(db, "les_001").vocab.find((v) => v.term === "fill a void")!;
    expect(word.meaning).toBe("lấp chỗ trống");
    await waitFor(() => expect(freshQuestions(db, word.id).length).toBeGreaterThan(0), GENERATING);
  });

  it("after Cancel with a word form open, the next edit can be saved with Done", async () => {
    const { user } = await openEdit(DIALOGUE);
    await openTab(user, /^Words/);
    await user.click(screen.getByRole("button", { name: "Edit generation" }));
    const cancels = screen.getAllByRole("button", { name: "Cancel" });
    await user.click(cancels[0]); // the edit mode's, in the header
    const ask = screen.getByRole("alertdialog", { name: "Discard your changes?" });
    expect(ask.textContent).toContain("The word you are editing will be lost.");
    expect(ask.textContent).not.toContain("Lesson info");
    await user.click(screen.getByRole("button", { name: "Discard" }));
    await user.click(await screen.findByRole("button", { name: "Edit" }));
    await screen.findByRole("heading", { level: 1, name: "Edit lesson" });
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Done" }).disabled).toBe(false);
  });

  it("Done with no changes saves nothing and goes back to read mode", async () => {
    const db = createDb();
    const before = lessonIn(db, "les_001").updatedAt;
    const { user } = await openEdit(DIALOGUE, db);
    await done(user);
    await readMode("A garden for all ages");
    expect(lessonIn(db, "les_001").updatedAt).toBe(before);
  });

  it("saves title, level, topics, series and source on Done", async () => {
    const db = createDb();
    const { user } = await openEdit(DIALOGUE, db);
    await user.clear(field("Title"));
    await user.type(field("Title"), "Old and young together");
    await user.click(screen.getByRole("radio", { name: "Hard" }));
    await user.click(await screen.findByRole("checkbox", { name: "Science" }));
    await user.click(screen.getByRole("button", { name: "New topic" }));
    await user.type(screen.getByRole("textbox", { name: "New topic" }), "Health{Enter}");
    await user.clear(screen.getByRole("combobox", { name: /^Series/ }));
    await user.clear(field(/^Source/));
    await user.type(field(/^Source/), "BBC Learning English");
    await done(user);

    await readMode("Old and young together");
    const info = screen.getByRole("list", { name: "Lesson info" });
    expect(
      within(info)
        .getAllByRole("listitem")
        .map((li) => li.textContent),
    ).toEqual(["Hard", "Family", "Society", "Science", "Health", "BBC Learning English"]);
    expect(lessonIn(db, "les_001")).toMatchObject({
      title: "Old and young together",
      level: "HARD",
      source: "BBC Learning English",
    });
    expect(lessonIn(db, "les_001").series).toBeUndefined();
  });

  it("needs a title and stays in edit mode without one", async () => {
    const { user } = await openEdit(DIALOGUE);
    await user.clear(field("Title"));
    await done(user);
    expect(screen.getByText("Title is required.")).toBeTruthy();
    expect(screen.getByRole("heading", { level: 1, name: "Edit lesson" })).toBeTruthy();
  });

  it("allows at most 5 topics: then the other boxes are disabled", async () => {
    const { user } = await openEdit(DIALOGUE); // Family and Society ticked
    await user.click(screen.getByRole("button", { name: "New topic" }));
    const newTopic = screen.getByRole("textbox", { name: "New topic" });
    for (const t of ["A", "B", "C"]) await user.type(newTopic, `${t}{Enter}`);
    expect(screen.getByRole<HTMLInputElement>("checkbox", { name: "C" }).checked).toBe(true);
    expect(screen.getByRole<HTMLInputElement>("checkbox", { name: "Science" }).disabled).toBe(true);
    expect(newTopic).toHaveProperty("disabled", true);
    await user.click(screen.getByRole("checkbox", { name: "A" }));
    expect(screen.getByRole<HTMLInputElement>("checkbox", { name: "Science" }).disabled).toBe(false);
  });
});

describe("S3 edit mode: tabs", () => {
  it("shows one part at a time in three tabs; Words shows how many words", async () => {
    const { user } = await openEdit(DIALOGUE);
    const tabs = screen.getAllByRole("tab").map((t) => t.textContent);
    expect(tabs).toEqual(["Lesson info", "Notes", "Words (10)"]);
    expect(screen.getByRole("textbox", { name: "Title" })).toBeTruthy();
    expect(screen.queryByRole("textbox", { name: "Summary" })).toBeNull();
    await openTab(user, /^Notes/);
    expect(screen.getByRole("textbox", { name: "Summary" })).toBeTruthy();
    expect(screen.queryByRole("textbox", { name: "Title" })).toBeNull();
  });

  it("moves between the tabs with the arrow keys", async () => {
    const { user } = await openEdit(DIALOGUE);
    screen.getByRole("tab", { name: "Lesson info" }).focus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: "Notes" }).getAttribute("aria-selected")).toBe("true");
    expect(document.activeElement).toBe(screen.getByRole("tab", { name: "Notes" }));
    await user.keyboard("{ArrowLeft}{ArrowLeft}");
    expect(screen.getByRole("tab", { name: /^Words/ }).getAttribute("aria-selected")).toBe("true");
  });

  it("keeps what was typed and an open word form when the owner looks at another tab", async () => {
    const { user } = await openEdit(DIALOGUE);
    await user.type(field("Title"), "!");
    await openTab(user, /^Words/);
    await user.click(screen.getByRole("button", { name: "Edit generation" }));
    await openTab(user, /^Lesson info/);
    expect(field("Title").value).toBe("A garden for all ages!");
    await openTab(user, /^Words/);
    expect(screen.getByRole("form", { name: "Edit generation" })).toBeTruthy();
  });

  it("Done with a missing title opens the Lesson info tab to show why", async () => {
    const { user } = await openEdit(DIALOGUE);
    await user.clear(field("Title"));
    await openTab(user, /^Notes/);
    await done(user);
    expect(screen.getByRole("tab", { name: "Lesson info" }).getAttribute("aria-selected")).toBe("true");
    expect(screen.getByText("Title is required.")).toBeTruthy();
  });
});

describe("S3 edit mode: words", () => {
  it("an edited word gets new questions on Done, and the quiz can start at once", async () => {
    const db = createDb();
    const { user } = await openEdit(DIALOGUE, db);
    await editWord(user, "generation", "thế hệ (nhóm người cùng độ tuổi)");
    expect(within(row("generation")).getByText("Not in quiz yet")).toBeTruthy();
    expect(freshQuestions(db, "voc_001_01")).toHaveLength(0);

    await done(user);
    await readMode("A garden for all ages");
    expect(screen.getByRole("link", { name: "Start quiz" })).toBeTruthy();
    await waitFor(() => expect(freshQuestions(db, "voc_001_01")).toHaveLength(8), GENERATING);
    await waitFor(() => expect(screen.queryByRole("status")).toBeNull());
    // Another word's questions, left alone.
    expect(db.questions.filter((q) => q.id.startsWith("q_001_02"))).toHaveLength(8);
  });

  it("saving a word with no changes keeps its questions", async () => {
    const db = createDb();
    const { user } = await openEdit(DIALOGUE, db);
    await openTab(user, /^Words/);
    await user.click(screen.getByRole("button", { name: "Edit generation" }));
    await user.click(screen.getByRole("button", { name: "Save word" }));
    await waitFor(() => expect(screen.queryByRole("form")).toBeNull());
    expect(freshQuestions(db, "voc_001_01")).toHaveLength(8);
  });

  it("adds a word, which gets questions on Done", async () => {
    const db = createDb();
    const { user } = await openEdit(DIALOGUE, db);
    await openTab(user, /^Words/);
    await user.click(screen.getByRole("button", { name: "Add word" }));
    const form = screen.getByRole("form", { name: "New word" });
    await user.type(within(form).getByRole("textbox", { name: "Word / phrase" }), "bridge the gap");
    await user.selectOptions(within(form).getByRole("combobox", { name: "Word type" }), "Idiom");
    await user.type(within(form).getByRole("textbox", { name: "Meaning" }), "thu hẹp khoảng cách");
    await user.type(
      within(form).getByRole("textbox", { name: "Extra example" }),
      "Music can bridge the gap between generations.",
    );
    await user.click(within(form).getByRole("button", { name: "Add word" }));

    await waitFor(() => expect(within(row("bridge the gap")).getByText("Not in quiz yet")).toBeTruthy());
    const word = lessonIn(db, "les_001").vocab.find((v) => v.term === "bridge the gap")!;
    expect(word).toMatchObject({ partOfSpeech: "IDIOM", groupName: "Energy & Taking Part" });

    await done(user);
    await waitFor(() => expect(freshQuestions(db, word.id)).toHaveLength(8), GENERATING);
  });

  it("deletes a word after confirming; its past answers stay", async () => {
    const db = createDb();
    const { user } = await openEdit(DIALOGUE, db);
    await openTab(user, /^Words/);
    await user.click(screen.getByRole("button", { name: "Delete generation" }));
    await user.click(
      within(screen.getByRole("group", { name: "Delete generation?" })).getByRole("button", { name: "Delete" }),
    );

    await waitFor(() => expect(screen.queryByRole("rowheader", { name: /^generation/ })).toBeNull());
    expect(db.questions.some((q) => q.vocabId === "voc_001_01")).toBe(false);
    expect(db.attempts.some((a) => a.questionId === "q_001_01_fill")).toBe(true);
  });

  it("bold words follow the word list: a deleted word loses its bold, a new word gets it", async () => {
    const { user } = await openEdit(DIALOGUE);
    await openTab(user, /^Words/);
    await user.click(screen.getByRole("button", { name: "Delete generation" }));
    await user.click(
      within(screen.getByRole("group", { name: "Delete generation?" })).getByRole("button", { name: "Delete" }),
    );
    await waitFor(() => expect(screen.queryByRole("rowheader", { name: /^generation/ })).toBeNull());
    await user.click(screen.getByRole("button", { name: "Add word" }));
    const form = screen.getByRole("form", { name: "New word" });
    await user.type(within(form).getByRole("textbox", { name: "Word / phrase" }), "nursery");
    await user.type(within(form).getByRole("textbox", { name: "Meaning" }), "nhà trẻ");
    await user.type(within(form).getByRole("textbox", { name: "Extra example" }), "The nursery opens at eight.");
    await user.click(within(form).getByRole("button", { name: "Add word" }));
    await waitFor(() => expect(row("nursery")).toBeTruthy());
    await done(user);

    await readMode("A garden for all ages");
    const bold = (section: string) =>
      [...screen.getByRole("region", { name: section }).querySelectorAll("strong")].map((s) =>
        s.textContent?.toLowerCase(),
      );
    expect(bold("Summary")).not.toContain("generations");
    expect(bold("Transcript")).not.toContain("generation");
    expect(bold("Transcript")).toContain("nursery");
  });

  it("edits the summary, grammar points and study tips; Done saves them and no question goes stale", async () => {
    const db = createDb();
    const { user } = await openEdit(DIALOGUE, db);
    await openTab(user, /^Notes/);
    const summary = screen.getByRole("textbox", { name: "Summary" });
    await user.clear(summary);
    await user.type(summary, "A nursery opens in a retirement village.");

    await user.click(screen.getByRole("button", { name: "Delete grammar point 2" }));
    await user.click(screen.getByRole("button", { name: "Add grammar point" }));
    const points = screen.getAllByRole("group", { name: /^Grammar point/ });
    const added = points[points.length - 1];
    await user.type(within(added).getByRole("textbox", { name: "Structure" }), "used to + verb");
    await user.type(within(added).getByRole("textbox", { name: "Usage" }), "thói quen trong quá khứ");
    await user.type(within(added).getByRole("textbox", { name: "Example" }), "I used to play outside.");

    const tips = screen.getByRole("textbox", { name: "Study tips, one per line" });
    await user.clear(tips);
    await user.type(tips, "Mẹo một.{enter}{enter}Mẹo hai.");
    await done(user);

    await readMode("A garden for all ages");
    expect(screen.getByRole("region", { name: "Summary" }).textContent).toContain(
      "A nursery opens in a retirement village.",
    );
    const grammar = screen.getByRole("region", { name: "Grammar" }).textContent;
    expect(grammar).toContain("used to + verb");
    expect(grammar).not.toContain("whereas");
    expect(
      within(screen.getByRole("region", { name: "Study tips" }))
        .getAllByRole("listitem")
        .map((li) => li.textContent),
    ).toEqual(["Mẹo một.", "Mẹo hai."]);
    expect(lessonIn(db, "les_001").vocab.every((v) => freshQuestions(db, v.id).length > 0)).toBe(true);
  });

  it("waits for an open word form before Done", async () => {
    const { user } = await openEdit(DIALOGUE);
    await openTab(user, /^Words/);
    await user.click(screen.getByRole("button", { name: "Edit generation" }));
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Done" }).disabled).toBe(true);
    const form = screen.getByRole("form", { name: "Edit generation" });
    await user.click(within(form).getByRole("button", { name: "Cancel" }));
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Done" }).disabled).toBe(false);
  });
});

describe("S3: words not in the quiz yet", () => {
  it("a failed Done call names the words not in the quiz yet, and Try again makes their questions", async () => {
    const db = createDb();
    const fail = http.post(
      `${origin}/api/lessons/:id/quiz/generate`,
      () => HttpResponse.json({ message: "AI is busy" }, { status: HTTP_STATUS.SERVICE_UNAVAILABLE }),
      {
        once: true,
      },
    );
    const { user } = await openEdit(DIALOGUE, db, [fail]);
    await editWord(user, "generation", "thế hệ mới");
    await done(user);

    const notice = await screen.findByRole("status");
    await waitFor(() =>
      expect(notice.textContent).toContain('"generation" is not in the quiz yet. Could not make them: AI is busy'),
    );
    await user.click(within(notice).getByRole("button", { name: "Try again" }));
    await waitFor(() => expect(screen.queryByRole("status")).toBeNull(), GENERATING);
    expect(freshQuestions(db, "voc_001_01")).toHaveLength(8);
  });

  it("shows the notice for a lesson that already has stale words", async () => {
    const db = createDb();
    const { user } = renderRoutes(routes, { url: NO_TRANSCRIPT, db });
    const notice = await screen.findByRole("status");
    expect(notice.textContent).toContain('"put off" is not in the quiz yet.');
    await user.click(within(notice).getByRole("button", { name: "Try again" }));
    await waitFor(() => expect(screen.queryByRole("status")).toBeNull(), GENERATING);
    expect(freshQuestions(db, "voc_003_04")).toHaveLength(8);
  });

  it("a lesson whose quiz is being made waits, then shows Start quiz", async () => {
    const db = createDb();
    const lesson = lessonIn(db, "les_002");
    lesson.status = "GENERATING_QUIZ";
    renderRoutes(routes, { url: READING, db });
    const button = await screen.findByRole<HTMLButtonElement>("button", { name: "Creating quiz..." });
    expect(button.disabled).toBe(true);
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Edit" }).disabled).toBe(true);
    lesson.status = "READY";
    expect(await screen.findByRole("link", { name: "Start quiz" }, { timeout: 4000 })).toBeTruthy();
  });

  it("a lesson whose first quiz failed says Quiz failed, and Create quiz makes the questions", async () => {
    const db = createDb();
    const { user } = renderRoutes(routes, { url: READING, db });
    expect((await screen.findByRole("alert")).textContent).toContain("Quiz failed");
    expect(screen.queryByRole("status")).toBeNull(); // no "not in the quiz yet" notice
    await user.click(screen.getByRole("button", { name: "Create quiz" }));
    expect(await screen.findByRole("link", { name: "Start quiz" }, GENERATING)).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
    expect(lessonIn(db, "les_002").status).toBe("READY");
    expect(lessonIn(db, "les_002").vocab.every((v) => freshQuestions(db, v.id).length > 0)).toBe(true);
  });
});

describe("S3: why new questions cannot be made", () => {
  it("says a refused key, with Check my key, only until the key is replaced (S3-AC23)", async () => {
    const db = dbWithOwnKey(false);
    const { user } = renderRoutes(routes, { url: NO_TRANSCRIPT, db, aiKeyStopped: true });
    const notice = await screen.findByRole("status");
    await user.click(within(notice).getByRole("button", { name: "Try again" }));

    await waitFor(() =>
      expect(screen.getByRole("status").textContent).toContain(
        '"put off" is not in the quiz yet. Your AI key does not work any more. Check it in Settings, then try again.',
      ),
    );
    expect(await linksTo("Check my key")).toBe("/settings");
    expect(tryAgain()).toBeNull();

    db.aiKeys[KIM].works = true; // a new key, saved in another tab
    fireEvent(window, new Event("visibilitychange")); // the learner comes back to this tab
    await waitFor(() => expect(tryAgain()).toBeTruthy());
    expect(screen.queryByRole("link", { name: "Check my key" })).toBeNull();
    expect(screen.getByRole("status").textContent).toContain('"put off" is not in the quiz yet.');
    expect(screen.getByRole("status").textContent).not.toMatch(/does not work|Could not make them/);
  });

  it("says as soon as S3 opens that today's 10 times are used, with Add my key (S3-AC23)", async () => {
    // Far from midnight, so that "today" stays the same day.
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-10T01:00:00.000Z"));
    onTestFinished(() => void vi.useRealTimers());
    const db = createDb();
    db.aiUse = Array.from({ length: 10 }, () => ({ userId: KIM, kind: "REMAKE", at: new Date().toISOString() }));
    renderRoutes(routes, { url: NO_TRANSCRIPT, db });

    expect(await linksTo("Add my key")).toBe("/settings");
    expect(screen.getByRole("status").textContent).toContain(
      '"put off" is not in the quiz yet. You have made new questions 10 times today. Come back tomorrow, or add your own AI key to make more now.',
    );
    expect(tryAgain()).toBeNull();
  });

  it("says a call was refused for the budget, even if the usage cannot be loaded again (S3-AC23)", async () => {
    const db = createDb();
    const { user } = renderRoutes(routes, { url: NO_TRANSCRIPT, db });
    const notice = await screen.findByRole("status");
    await act(() => delay(50)); // the usage has loaded, with the budget not yet used up
    const usageDown = http.get(`${origin}/api/ai-usage`, () =>
      HttpResponse.json({ code: "SERVER_ERROR" }, { status: HTTP_STATUS.INTERNAL_SERVER_ERROR }),
    );
    server.use(usageDown, ...createHandlers(db, origin, { budgetUsedUp: true })); // it runs out while S3 is open
    await user.click(within(notice).getByRole("button", { name: "Try again" }));

    expect(await linksTo("Add my key")).toBe("/settings");
    expect(screen.getByRole("status").textContent).toContain(
      '"put off" is not in the quiz yet. Free new questions are paused until next month. Add your own AI key to make them now.',
    );
    expect(tryAgain()).toBeNull();
  });

  it("says the first quiz failed because of the key, while the key does not work (S3-AC23)", async () => {
    const line =
      'Quiz failed: could not create the quiz. Your AI key does not work any more. Check it in Settings, then press "Create quiz".';
    const db = dbWithOwnKey(true);
    const { user, router } = renderRoutes(routes, { url: READING, db, aiKeyStopped: true });
    await user.click(await screen.findByRole("button", { name: "Create quiz" }));
    await waitFor(() => expect(screen.getByRole("alert").textContent).toContain(line));
    expect(await linksTo("Check my key")).toBe("/settings");

    db.aiKeys[KIM].works = true; // a new key, saved in another tab
    fireEvent(window, new Event("visibilitychange"));
    await waitFor(() =>
      expect(screen.getByRole("alert").textContent).toContain(
        'Quiz failed: could not create the quiz. Press "Create quiz" to try again.',
      ),
    );
    expect(screen.queryByRole("link", { name: "Check my key" })).toBeNull();

    db.aiKeys[KIM].works = false; // the new one stops too, and S3 is opened afresh
    await act(() => router.navigate("/settings"));
    await act(() => router.navigate(READING));
    await waitFor(() => expect(screen.getByRole("alert").textContent).toContain(line));
    expect(await linksTo("Check my key")).toBe("/settings");
    expect(screen.getByRole("button", { name: "Create quiz" })).toBeTruthy();
  });

  it("says the key does not work when it stops while an open page waits for the quiz (S3-AC23)", async () => {
    const db = dbWithOwnKey(true);
    const lesson = lessonIn(db, "les_002");
    lesson.status = "GENERATING_QUIZ";
    renderRoutes(routes, { url: READING, db });
    await screen.findByRole("button", { name: "Creating quiz..." });
    await act(() => delay(50)); // the usage has loaded, with the key still working

    db.aiKeys[KIM].works = false;
    lesson.status = "FAILED";

    await waitFor(
      () =>
        expect(screen.getByRole("alert").textContent).toContain(
          'Quiz failed: could not create the quiz. Your AI key does not work any more. Check it in Settings, then press "Create quiz".',
        ),
      { timeout: 4000 },
    );
    expect(await linksTo("Check my key")).toBe("/settings");
  }, 10000);

  // Noon by the device's clock, which is the learner's.
  async function pressCreateQuizWithNoTriesLeft() {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 10, 12, 0));
    onTestFinished(() => void vi.useRealTimers());
    const db = createDb();
    db.aiUse = Array.from({ length: 10 }, () => ({ userId: KIM, kind: "CREATE_QUIZ", at: new Date().toISOString() }));
    const { user } = renderRoutes(routes, { url: READING, db });
    await user.click(await screen.findByRole("button", { name: "Create quiz" }));
    return db;
  }

  it("says today's tries at Create quiz are used, with Add my key instead of the button (S3-AC34)", async () => {
    const db = await pressCreateQuizWithNoTriesLeft();

    expect(await linksTo("Add my key")).toBe("/settings");
    expect(screen.getByRole("alert").textContent).toContain(
      "Quiz failed: could not create the quiz. You have tried too many times today. Come back tomorrow, or add your own AI key.",
    );
    expect(screen.queryByRole("button", { name: "Create quiz" })).toBeNull();

    db.aiKeys[KIM] = { provider: "ANTHROPIC", maskedKey: "sk-ant-...1234", works: true };
    fireEvent(window, new Event("visibilitychange")); // the learner comes back to this tab
    expect(await screen.findByRole("button", { name: "Create quiz" })).toBeTruthy();
    expect(screen.getByRole("alert").textContent).toContain(
      'Quiz failed: could not create the quiz. Press "Create quiz" to try again.',
    );
    expect(screen.queryByRole("link", { name: "Add my key" })).toBeNull();
  });

  it.each([
    ["the page becomes visible", () => fireEvent(document, new Event("visibilitychange", { bubbles: true }))],
    ["the window gets the focus", () => fireEvent.focus(window)],
  ])("offers Create quiz again when %s on a later day, not the same day (S3-AC34)", async (_, comeBack) => {
    await pressCreateQuizWithNoTriesLeft();
    await linksTo("Add my key");

    vi.setSystemTime(new Date(2026, 11, 10, 23, 50));
    comeBack();
    await act(() => delay(50)); // anything asked again has been answered
    expect(screen.getByRole("alert").textContent).toContain("You have tried too many times today.");
    expect(screen.queryByRole("button", { name: "Create quiz" })).toBeNull();

    vi.setSystemTime(new Date(2026, 11, 11, 0, 10));
    comeBack();
    const again = await screen.findByRole<HTMLButtonElement>("button", { name: "Create quiz" });
    expect(again.disabled).toBe(false);
    expect(screen.getByRole("alert").textContent).not.toContain("too many times");
  });
});

describe("S3: more than 50 words to make questions for", () => {
  const status = () => screen.getByRole("status");
  const sixtyStale = (db: MockDb) => {
    addWords(db, "les_003", 59); // with "put off", 60 words
    return renderRoutes(routes, { url: NO_TRANSCRIPT, db, quizDelayMs: 200 });
  };
  const tryAgainInLine = () => within(status()).getByRole("button", { name: "Try again" });

  it("makes them 50 at a time: the line names the words left over, with Try again (S3-AC10)", async () => {
    const { user } = sixtyStale(createDb());
    await screen.findByRole("status");
    await act(() => delay(50)); // the usage has loaded, with no own key
    await user.click(tryAgainInLine());
    await waitFor(() => expect(status().textContent).toContain("Making new questions"));
    expect(status().textContent).toContain("Making new questions for 50 words...");
    await waitFor(() => expect(status().textContent).toContain("10 words are not in the quiz yet."), GENERATING);

    await user.click(tryAgainInLine());
    await waitFor(() => expect(screen.queryByRole("status")).toBeNull(), GENERATING);
  });

  it("counts every word while the call runs with an own key (S3-AC10)", async () => {
    const { user } = sixtyStale(dbWithOwnKey(true));
    await screen.findByRole("status");
    await user.click(tryAgainInLine());
    await waitFor(() => expect(status().textContent).toContain("Making new questions for 60 words..."));
  });
});

describe("S3: how long a text can be", () => {
  it("does not let an edit box take more than its limit, and stops at 50 grammar points (S2-AC24)", async () => {
    const db = createDb();
    const lesson = lessonIn(db, "les_001");
    lesson.grammar = Array.from({ length: 49 }, () => ({ ...lesson.grammar[0] }));
    const { user } = await openEdit(DIALOGUE, db);
    await user.click(screen.getByRole("button", { name: "New topic" }));

    expect({
      title: field("Title").maxLength,
      description: field("Description").maxLength,
      topic: field("New topic").maxLength,
      series: screen.getByRole<HTMLInputElement>("combobox", { name: "Series" }).maxLength,
      source: field(/^Source/).maxLength,
      media: field(/^Media link/).maxLength,
    }).toEqual({ title: 200, description: 150, topic: 50, series: 50, source: 2000, media: 2000 });

    await openTab(user, /^Notes/);
    const point = within(screen.getAllByRole("group", { name: /^Grammar point/ })[0]);
    const inPoint = (name: string) => point.getByRole<HTMLInputElement>("textbox", { name }).maxLength;
    expect({
      summary: field("Summary").maxLength,
      structure: inPoint("Structure"),
      usage: inPoint("Usage"),
      example: inPoint("Example"),
      tips: field("Study tips, one per line").maxLength,
    }).toEqual({ summary: 5000, structure: 500, usage: 500, example: 500, tips: -1 }); // -1: none

    const add = screen.getByRole<HTMLButtonElement>("button", { name: "Add grammar point" });
    expect(add.disabled).toBe(false);
    await user.click(add);
    expect(add.disabled).toBe(true);

    await openTab(user, /^Words/);
    await user.click(screen.getByRole("button", { name: "Edit generation" }));
    const form = within(screen.getByRole("form", { name: "Edit generation" }));
    const inForm = (name: string | RegExp, role = "textbox") =>
      form.getByRole<HTMLInputElement>(role, { name }).maxLength;
    expect({
      term: inForm("Word / phrase"),
      meaning: inForm("Meaning"),
      fromLesson: inForm(/^Example from the lesson/),
      extra: inForm("Extra example"),
      group: inForm("Group", "combobox"),
    }).toEqual({ term: 100, meaning: 500, fromLesson: 500, extra: 500, group: 100 });
  }, 10000);

  it("says why a study tip over 500 characters is not saved, and keeps edit mode and the tips (S2-AC24)", async () => {
    const { user } = await openEdit(DIALOGUE);
    await openTab(user, /^Notes/);
    const tips = "a".repeat(501);
    fireEvent.change(field("Study tips, one per line"), { target: { value: tips } });
    await done(user);

    expect((await screen.findByRole("alert")).textContent).toMatch(/^Could not save the lesson: ./);
    expect(screen.getByRole("heading", { level: 1, name: "Edit lesson" })).toBeTruthy();
    expect(field("Study tips, one per line").value).toBe(tips);
  });
});

describe("S3: notes and quiz in one step", () => {
  it("a lesson created on S2 shows Creating quiz..., then Start quiz without pressing anything", async () => {
    const db = createDb();
    const { user } = renderRoutes(routes, { url: "/lessons/new", db });
    await user.click(await screen.findByRole("tab", { name: "Word list" }));
    await user.type(screen.getByRole("textbox", { name: "Title" }), "My words");
    await user.click(screen.getByRole("radio", { name: "Easy" }));
    await user.type(screen.getByRole("textbox", { name: "Words, one per line" }), "look forward to{enter}get along");
    await user.click(screen.getByRole("button", { name: "Create lesson" }));

    await readMode("My words");
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Creating quiz..." }).disabled).toBe(true);
    expect(await screen.findByRole("link", { name: "Start quiz" }, { timeout: 4000 })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Create quiz" })).toBeNull();
  });
});

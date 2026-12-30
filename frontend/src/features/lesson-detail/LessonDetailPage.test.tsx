// @vitest-environment jsdom
import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HTTP_STATUS } from "../../constants/http";
import { createDb, FRIEND } from "../../mocks/db";
import { origin, renderRoutes } from "../../test/render";
import { shareWith } from "../../test/share";
import { LessonDetailPage } from "./LessonDetailPage";

const routes = [
  { path: "/lessons", element: <p>Lessons page</p> },
  { path: "/lessons/:id", element: <LessonDetailPage /> },
  { path: "/lessons/:id/quiz", element: <p>Quiz page</p> },
];

const DIALOGUE = "/lessons/les_001"; // YouTube, dialogue, READY
const READING = "/lessons/les_002"; // audio, reading, FAILED
const NO_TRANSCRIPT = "/lessons/les_003"; // no media, no transcript

const sectionTitles = () => screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
const section = (name: string) => screen.getByRole("region", { name });

describe("S3 Lesson detail, read mode", () => {
  it("shows the sections in the order screens.md gives", async () => {
    renderRoutes(routes, { url: DIALOGUE });
    await screen.findByRole("heading", { level: 1, name: "A garden for all ages" });
    expect(sectionTitles()).toEqual(["Summary", "Transcript", "Vocabulary", "Grammar", "Study tips"]);
    const player = screen.getByTitle(/^Video:/);
    expect(player.compareDocumentPosition(section("Summary")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("shows level, topics, series and source under the title, the source as a link", async () => {
    renderRoutes(routes, { url: DIALOGUE });
    const info = await screen.findByRole("list", { name: "Lesson info" });
    const items = within(info)
      .getAllByRole("listitem")
      .map((li) => li.textContent);
    expect(items).toEqual(["Medium", "Family", "Society", "Two Cups of Tea", "example.com"]);
    expect(within(info).getByRole("link", { name: "example.com" }).getAttribute("href")).toBe(
      "https://example.com/two-cups-of-tea/a-garden-for-all-ages",
    );
  });

  it("leaves out lesson info that is missing", async () => {
    renderRoutes(routes, { url: NO_TRANSCRIPT }); // no series, no source
    const info = await screen.findByRole("list", { name: "Lesson info" });
    expect(
      within(info)
        .getAllByRole("listitem")
        .map((li) => li.textContent),
    ).toEqual(["Easy", "Daily life"]);
  });

  it("hides empty sections", async () => {
    renderRoutes(routes, { url: NO_TRANSCRIPT });
    await screen.findByRole("heading", { level: 1, name: "Everyday phrasal verbs" });
    expect(sectionTitles()).toEqual(["Vocabulary", "Study tips"]);
    expect(screen.queryByTitle(/^Video:/)).toBeNull();
    expect(screen.queryByLabelText(/^Audio:/)).toBeNull();
  });

  it("plays YouTube media in an embedded player", async () => {
    renderRoutes(routes, { url: DIALOGUE });
    const frame = await screen.findByTitle(/^Video:/);
    expect(frame.getAttribute("src")).toBe("https://www.youtube.com/embed/REPLACE_WITH_REAL_ID");
  });

  it("plays an mp3 link in an audio player", async () => {
    renderRoutes(routes, { url: READING });
    const audio = await screen.findByLabelText(/^Audio:/);
    expect(audio.tagName).toBe("AUDIO");
    expect(audio.getAttribute("src")).toBe("https://example.com/audio/faces-in-everyday-things.mp3");
    expect(audio.hasAttribute("controls")).toBe(false);
    expect(screen.getByRole("button", { name: "Play audio" })).toBeTruthy();
    expect(screen.getByRole("slider", { name: "Position in the audio" })).toBeTruthy();
  });

  it("plays and pauses the audio, and shows where it is", async () => {
    const { user } = renderRoutes(routes, { url: READING });
    const audio = await screen.findByLabelText<HTMLAudioElement>(/^Audio:/);
    const play = vi.spyOn(audio, "play").mockImplementation(async () => void audio.dispatchEvent(new Event("play")));
    Object.defineProperty(audio, "duration", { value: 372, configurable: true });
    audio.dispatchEvent(new Event("loadedmetadata"));
    await user.click(screen.getByRole("button", { name: "Play audio" }));
    expect(play).toHaveBeenCalled();
    expect(await screen.findByRole("button", { name: "Pause audio" })).toBeTruthy();
    expect(screen.getByText("6:12")).toBeTruthy();
  });

  it("says when the audio cannot be loaded, with a link to the file", async () => {
    renderRoutes(routes, { url: READING });
    const audio = await screen.findByLabelText(/^Audio:/);
    audio.dispatchEvent(new Event("error"));
    expect(await screen.findByText(/Could not load the audio/)).toBeTruthy();
    expect(screen.getByRole("link", { name: "Open the audio file" }).getAttribute("href")).toBe(
      "https://example.com/audio/faces-in-everyday-things.mp3",
    );
    expect(screen.queryByRole("button", { name: "Play audio" })).toBeNull();
  });

  it("has a Jump to row with a link to each part on the page", async () => {
    renderRoutes(routes, { url: NO_TRANSCRIPT });
    const jump = await screen.findByRole("navigation", { name: "Jump to" });
    const links = within(jump).getAllByRole("link");
    expect(links.map((l) => l.textContent)).toEqual(["Vocabulary", "Study tips"]);
    expect(links.map((l) => document.getElementById(l.getAttribute("href")!.slice(1))?.textContent)).toEqual([
      "Vocabulary",
      "Study tips",
    ]);
  });

  it("shows vocabulary in bold in the summary", async () => {
    renderRoutes(routes, { url: DIALOGUE });
    const summary = await screen.findByRole("region", { name: "Summary" });
    const bold = [...summary.querySelectorAll("strong")].map((s) => s.textContent);
    expect(bold).toContain("retired");
    expect(bold).toContain("join in");
    expect(summary.textContent).not.toContain("**");
  });

  it("shows the speaker of each part of a dialogue", async () => {
    renderRoutes(routes, { url: DIALOGUE });
    const transcript = await screen.findByRole("region", { name: "Transcript" });
    const speakers = within(transcript)
      .getAllByRole("term")
      .map((t) => t.textContent);
    expect(speakers.slice(0, 2)).toEqual(["Mia", "Jack"]);
    expect(within(transcript).queryByRole("list")).toBeNull();
  });

  it("numbers the paragraphs of a reading", async () => {
    renderRoutes(routes, { url: READING });
    const transcript = await screen.findByRole("region", { name: "Transcript" });
    const list = within(transcript).getByRole("list");
    expect(list.tagName).toBe("OL");
    expect(within(list).getAllByRole("listitem")).toHaveLength(5);
    expect(within(transcript).queryByRole("term")).toBeNull();
    expect([...transcript.querySelectorAll("strong")].map((s) => s.textContent)).toContain("inanimate");
  });

  it("shows vocabulary as one table per group", async () => {
    renderRoutes(routes, { url: DIALOGUE });
    const vocab = await screen.findByRole("region", { name: "Vocabulary" });
    const tables = within(vocab).getAllByRole("table");
    expect(
      within(vocab)
        .getAllByRole("heading", { level: 3 })
        .map((h) => h.textContent),
    ).toEqual(["Ages & Generations", "Idioms & Key Expressions", "Energy & Taking Part"]);
    expect(within(vocab).getByRole("table", { name: "Idioms & Key Expressions" })).toBe(tables[1]);
    expect(within(vocab).getByText("Ages & Generations").nextElementSibling?.textContent).toMatch(/^\d+ words$/);

    const columns = within(tables[0])
      .getAllByRole("columnheader")
      .map((c) => c.textContent);
    expect(columns).toEqual(["Word / phrase", "Word type", "Meaning", "Example"]);

    const cells = (term: string) =>
      within(vocab)
        .getByRole("rowheader", { name: new RegExp(`^${term}`) })
        .closest("tr")!;
    const generation = cells("generation");
    const [type, meaning, example] = generation.querySelectorAll("td");
    expect([type.textContent, meaning.textContent]).toEqual(["Noun", "thế hệ"]);
    // The lesson's example, then the extra one.
    expect(
      within(example as HTMLElement)
        .getAllByRole("listitem")
        .map((li) => li.textContent),
    ).toEqual([
      "A generation is a group of people who are about the same age.",
      "My grandparents' generation didn't grow up with smartphones.",
    ]);
    expect(within(vocab).queryByText("From source")).toBeNull();
  });

  it("shows only the extra example when there is no transcript", async () => {
    renderRoutes(routes, { url: NO_TRANSCRIPT });
    const vocab = await screen.findByRole("region", { name: "Vocabulary" });
    const row = within(vocab).getByRole("rowheader", { name: "run late" }).closest("tr")!;
    expect(
      within(row)
        .getAllByRole("listitem")
        .map((li) => li.textContent),
    ).toEqual(["Sorry, I'm running late - the Route 96 tram is stuck in traffic."]);
  });

  it("offers Start quiz only when the lesson is ready", async () => {
    const { user, router } = renderRoutes(routes, { url: DIALOGUE });
    await user.click(await screen.findByRole("link", { name: "Start quiz" }));
    expect(router.state.location.pathname).toBe("/lessons/les_001/quiz");
  });

  it("hides Start quiz on a lesson whose quiz failed", async () => {
    renderRoutes(routes, { url: READING });
    await screen.findByRole("heading", { level: 1 });
    expect(screen.queryByRole("link", { name: "Start quiz" })).toBeNull();
  });

  it("says when the lesson does not exist", async () => {
    renderRoutes(routes, { url: "/lessons/nope" });
    expect((await screen.findByRole("alert")).textContent).toContain("This lesson does not exist.");
  });

  it("shows an error with Try again when the lesson fails to load", async () => {
    const fail = http.get(
      `${origin}/api/lessons/:id`,
      () => HttpResponse.json({ message: "Server is down" }, { status: HTTP_STATUS.INTERNAL_SERVER_ERROR }),
      {
        once: true,
      },
    );
    const { user } = renderRoutes(routes, { url: DIALOGUE, overrides: [fail] });
    expect((await screen.findByRole("alert")).textContent).toContain("Server is down");
    await user.click(screen.getByRole("button", { name: "Try again" }));
    await screen.findByRole("heading", { level: 1, name: "A garden for all ages" });
  });
});

// Every fixture lesson, opened by the friend from its share link.
function sharedDb() {
  const db = createDb();
  shareWith(db, FRIEND, "les_001", "les_002", "les_003");
  return db;
}

describe("S3 Lesson detail, owner-only controls", () => {
  const heading = () => screen.findByRole("heading", { level: 1 });

  it("the owner sees Edit", async () => {
    renderRoutes(routes, { url: DIALOGUE });
    await heading();
    expect(screen.getByRole("button", { name: "Edit" })).toBeTruthy();
  });

  it("the owner sees Create quiz after a failed quiz", async () => {
    renderRoutes(routes, { url: READING });
    expect(await screen.findByRole("button", { name: "Create quiz" })).toBeTruthy();
    expect(screen.getByRole("alert").textContent).toContain("Quiz failed");
  });

  it("the owner sees which words are not in the quiz yet, with Try again", async () => {
    renderRoutes(routes, { url: NO_TRANSCRIPT });
    const notice = await screen.findByRole("status");
    expect(notice.textContent).toContain('"put off" is not in the quiz yet.');
    expect(within(notice).getByRole("button", { name: "Try again" })).toBeTruthy();
  });

  for (const [name, url] of [
    ["a ready lesson", DIALOGUE],
    ["a lesson whose quiz failed", READING],
    ["a lesson with words not in the quiz yet", NO_TRANSCRIPT],
  ])
    it(`someone who is not the owner sees no Edit, Create quiz, Try again or notice on ${name}`, async () => {
      renderRoutes(routes, { url, db: sharedDb(), as: FRIEND });
      await heading();
      expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
      expect(screen.queryByRole("button", { name: /Create quiz|Creating quiz/ })).toBeNull();
      expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
      expect(screen.queryByText(/not in the quiz yet|Quiz failed/)).toBeNull();
    });

  it("someone who is not the owner can still start the quiz", async () => {
    renderRoutes(routes, { url: DIALOGUE, db: sharedDb(), as: FRIEND });
    expect(await screen.findByRole("link", { name: "Start quiz" })).toBeTruthy();
  });
});

describe("S3 Lesson detail, 🔊", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("each word has a 🔊 button that asks the browser to say it in English", async () => {
    const speak = vi.fn();
    vi.stubGlobal("speechSynthesis", { speak, cancel: vi.fn() });
    vi.stubGlobal(
      "SpeechSynthesisUtterance",
      class {
        lang = "";
        constructor(public text: string) {}
      },
    );
    const { user } = renderRoutes(routes, { url: DIALOGUE, db: sharedDb(), as: FRIEND });
    const vocab = await screen.findByRole("region", { name: "Vocabulary" });
    const buttons = within(vocab).getAllByRole("button", { name: /^Say / });
    expect(buttons).toHaveLength(within(vocab).getAllByRole("rowheader").length);

    await user.click(within(vocab).getByRole("button", { name: "Say generation" }));
    expect(speak).toHaveBeenCalledOnce();
    expect(speak.mock.calls[0][0]).toMatchObject({ text: "generation", lang: expect.stringMatching(/^en/) });
  });

  it("shows no 🔊 when the browser cannot speak", async () => {
    renderRoutes(routes, { url: DIALOGUE });
    const vocab = await screen.findByRole("region", { name: "Vocabulary" });
    expect(within(vocab).queryByRole("button", { name: /^Say / })).toBeNull();
  });
});

// @vitest-environment jsdom
import { act, fireEvent, isInaccessible, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { HTTP_STATUS } from "../../constants/http";
import { createDb, FRIEND, type MockDb } from "../../mocks/db";
import { origin, renderRoutes, server } from "../../test/render";
import { sharedDb } from "../../test/share";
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

  it("links a lesson made from a link to that exact page, under the source's name, for a friend too (S3-AC31)", async () => {
    const db = sharedDb();
    const lesson = db.lessons.find((l) => l.id === "les_001")!;
    lesson.source = "BBC Learning English";
    lesson.link = "https://www.bbclearningenglish.com/features/a-garden";
    renderRoutes(routes, { url: DIALOGUE, db, as: FRIEND });
    const info = await screen.findByRole("list", { name: "Lesson info" });
    expect(within(info).getByRole("link", { name: "BBC Learning English" }).getAttribute("href")).toBe(
      "https://www.bbclearningenglish.com/features/a-garden",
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

  it("says the link no longer works for a lesson no longer shared (S3-AC22)", async () => {
    const db = sharedDb();
    delete db.lessons.find((l) => l.id === "les_001")!.shareToken;
    renderRoutes(routes, { url: DIALOGUE, db, as: FRIEND });
    expect(await screen.findByRole("heading", { name: "This link no longer works" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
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

describe("S3 Lesson detail, owner-only controls", () => {
  const heading = () => screen.findByRole("heading", { level: 1 });

  it("the owner sees Edit, then Share", async () => {
    renderRoutes(routes, { url: DIALOGUE });
    await heading();
    const edit = screen.getByRole("button", { name: "Edit" });
    const share = screen.getByRole("button", { name: "Share" });
    expect(edit.compareDocumentPosition(share) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("the owner sees Create quiz after a failed quiz", async () => {
    renderRoutes(routes, { url: READING });
    expect(await screen.findByRole("button", { name: "Create quiz" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Share" })).toBeTruthy();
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
    it(`someone who is not the owner sees who shared it and no owner's controls on ${name} (S3-AC14)`, async () => {
      renderRoutes(routes, { url, db: sharedDb(), as: FRIEND });
      await heading();
      const info = screen.getByRole("list", { name: "Lesson info" });
      expect(within(info).getAllByRole("listitem").at(-1)?.textContent).toBe("Shared by Kim");
      expect(screen.queryByRole("button", { name: "Share" })).toBeNull();
      expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
      expect(screen.queryByRole("button", { name: "More" })).toBeNull();
      expect(screen.queryByRole("button", { name: "Delete lesson" })).toBeNull();
      expect(screen.queryByRole("button", { name: /Create quiz|Creating quiz/ })).toBeNull();
      expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
      expect(screen.queryByText(/not in the quiz yet|Quiz failed/)).toBeNull();
    });

  it("someone who is not the owner can still start the quiz", async () => {
    renderRoutes(routes, { url: DIALOGUE, db: sharedDb(), as: FRIEND });
    expect(await screen.findByRole("link", { name: "Start quiz" })).toBeTruthy();
  });
});

describe("S3 Lesson detail, sharing", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  const card = () => screen.getByRole("dialog", { name: "Share this lesson" });
  const toggle = () => within(card()).getByRole<HTMLInputElement>("switch", { name: "Share by link" });
  const shareButton = () => screen.findByRole<HTMLButtonElement>("button", { name: "Share" });
  // The part of the card that is off may stay in the page while it fades, but nothing may reach it.
  const reachable = (el: Element | null) => !!el && !el.closest("[inert]") && !isInaccessible(el);
  const copyButton = () => screen.queryByRole("button", { name: "Copy link", hidden: true });
  const linkField = () => screen.queryByLabelText<HTMLInputElement>("Share link");
  const linkTo = (token: string | undefined) => `${window.location.origin}/shared/${token}`;
  const stored = (db: MockDb) => db.lessons.find((l) => l.id === "les_001")!;
  const sharedAlready = () => {
    const db = createDb();
    stored(db).shareToken = "share_old";
    return db;
  };

  async function openCard({ db = createDb() } = {}) {
    const r = renderRoutes(routes, { url: DIALOGUE, db });
    await r.user.click(await shareButton());
    return r;
  }

  // Keeps the request waiting until release() is called, then lets the mock API answer it.
  // With an answer of its own it takes one request only, so that the next one reaches the mock API.
  function hold(method: "put" | "delete", answer?: () => Response) {
    let release = () => {};
    const gate = new Promise<void>((resolve) => (release = resolve));
    const seen = { requests: 0 };
    server.use(
      http[method](
        `${origin}/api/lessons/les_001/share`,
        async () => {
          seen.requests += 1;
          await gate;
          return answer?.();
        },
        { once: !!answer },
      ),
    );
    return { seen, release: () => release() };
  }

  const serverDown = () =>
    HttpResponse.json({ message: "Server is down" }, { status: HTTP_STATUS.INTERNAL_SERVER_ERROR });
  const failOnce = (method: "put" | "delete") =>
    server.use(http[method](`${origin}/api/lessons/les_001/share`, serverDown, { once: true }));

  it("opens on a switch that is off, with no link, for a lesson not shared (S3-AC17)", async () => {
    await openCard();
    expect(within(card()).getByRole("switch", { name: "Share by link", description: "Off" })).toBe(toggle());
    expect(toggle().checked).toBe(false);
    expect(document.activeElement).toBe(toggle());
    expect(
      reachable(
        within(card()).getByText("Only you can see this lesson. Turn on sharing to get a link to send to a friend."),
      ),
    ).toBe(true);
    expect(reachable(copyButton())).toBe(false);
    expect(reachable(linkField())).toBe(false);
  });

  it("shows a link when turned on, removes it when turned off, and makes a new one after (S3-AC19)", async () => {
    const db = createDb();
    const { user } = await openCard({ db });

    await user.click(toggle());
    await waitFor(() => expect(reachable(copyButton())).toBe(true));
    const first = linkTo(stored(db).shareToken);
    expect(linkField()!.value).toBe(first);
    expect(linkField()!.readOnly).toBe(true);
    expect(toggle().checked).toBe(true);
    expect(within(card()).getByRole("switch", { description: "On: anyone with the link" })).toBe(toggle());
    for (const line of [
      "Your friend signs in with Google, studies this lesson and does its quizzes.",
      "Only you can change it. Their answers and scores stay private, and so do yours.",
      "Turn sharing off and this link stops working at once. Turning it on again makes a new link.",
    ])
      expect(reachable(within(card()).getByText(line))).toBe(true);

    await user.click(toggle());
    await waitFor(() => expect(reachable(copyButton())).toBe(false));
    expect(stored(db).shareToken).toBeUndefined();
    expect(toggle().checked).toBe(false);
    expect(linkField()?.value).toBe(first); // not emptied while the part fades

    await user.click(toggle());
    await waitFor(() => expect(reachable(copyButton())).toBe(true));
    expect(linkField()!.value).toBe(linkTo(stored(db).shareToken));
    expect(linkField()!.value).not.toBe(first);
  });

  it("moves the switch at once, ignores a second press and shows no link until the server answers", async () => {
    const { user } = await openCard();
    const { seen, release } = hold("put");

    await user.click(toggle());
    expect(toggle().checked).toBe(true);
    await waitFor(() => expect(seen.requests).toBe(1));
    expect(toggle().matches(":disabled")).toBe(false); // a disabled switch would lose the focus
    expect(document.activeElement).toBe(toggle());
    expect(reachable(copyButton())).toBe(false);
    await user.click(toggle());
    expect(toggle().checked).toBe(true);

    release();
    await waitFor(() => expect(reachable(copyButton())).toBe(true));
    expect(toggle().checked).toBe(true);
    expect(seen.requests).toBe(1);
  });

  it("keeps the link while turning off until the server answers, and it cannot be copied meanwhile", async () => {
    const { user } = await openCard({ db: sharedAlready() });
    expect(toggle().checked).toBe(true);
    expect(linkField()!.value).toBe(linkTo("share_old"));
    await navigator.clipboard.writeText("something else");
    const { seen, release } = hold("delete");

    await user.click(toggle());
    expect(toggle().checked).toBe(false);
    await waitFor(() => expect(seen.requests).toBe(1));
    expect(reachable(copyButton())).toBe(true);
    await user.click(copyButton()!);
    expect(await navigator.clipboard.readText()).toBe("something else");

    release();
    await waitFor(() => expect(reachable(copyButton())).toBe(false));
  });

  it("copies the whole link and says Copied for 2 seconds (S3-AC18)", async () => {
    await openCard({ db: sharedAlready() });
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

    fireEvent.click(copyButton()!);
    await pass(0);
    expect(within(card()).getByRole("button", { name: "Copied" })).toBeTruthy();
    expect(screen.getByText("Link copied").closest('[role="status"]')).toBeTruthy();
    await pass(1900);
    expect(within(card()).queryByRole("button", { name: "Copied" })).toBeTruthy();
    await pass(200);
    expect(within(card()).queryByRole("button", { name: "Copied" })).toBeNull();
    expect(reachable(copyButton())).toBe(true);

    vi.useRealTimers();
    expect(await navigator.clipboard.readText()).toBe(linkTo("share_old"));
  });

  it("selects the link and says so when the browser refuses to copy it", async () => {
    const { user } = await openCard({ db: sharedAlready() });
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new DOMException("Denied", "NotAllowedError"));

    await user.click(copyButton()!);
    const alert = await within(card()).findByRole("alert");
    expect(alert.textContent).toBe("Could not copy the link. Copy it from the box.");
    const field = linkField()!;
    expect([field.selectionStart, field.selectionEnd]).toEqual([0, field.value.length]);
    expect(within(card()).queryByRole("button", { name: "Copied" })).toBeNull();
  });

  it("puts the switch back and says why when turning on fails, and a second try works", async () => {
    const { user } = await openCard();
    failOnce("put");

    await user.click(toggle());
    const alert = await within(card()).findByRole("alert");
    expect(alert.textContent).toBe("Could not turn sharing on: Server is down");
    expect(toggle().checked).toBe(false);
    expect(reachable(copyButton())).toBe(false);

    await user.click(toggle());
    await waitFor(() => expect(reachable(copyButton())).toBe(true));
    expect(within(card()).queryByRole("alert")).toBeNull();
  });

  it("puts the switch back and keeps the link when turning off fails", async () => {
    const { user } = await openCard({ db: sharedAlready() });
    failOnce("delete");

    await user.click(toggle());
    const alert = await within(card()).findByRole("alert");
    expect(alert.textContent).toBe("Could not turn sharing off: Server is down");
    expect(toggle().checked).toBe(true);
    expect(reachable(copyButton())).toBe(true);
    expect(linkField()!.value).toBe(linkTo("share_old"));
  });

  it("opens again by itself when a change fails after the card was closed, and forgets the failure once read", async () => {
    const { user } = await openCard({ db: sharedAlready() });
    const { release } = hold("delete", serverDown);
    await user.click(toggle());
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();

    release();
    const reopened = await screen.findByRole("dialog", { name: "Share this lesson" });
    expect(within(reopened).getByRole("alert").textContent).toBe("Could not turn sharing off: Server is down");
    expect(toggle().checked).toBe(true);

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Share" }));
    expect(within(card()).queryByRole("alert")).toBeNull();
    expect(toggle().checked).toBe(true);
  });

  it("keeps a card that a failure opened through the next try, until the owner closes it", async () => {
    const { user } = await openCard();
    const first = hold("put", serverDown);
    await user.click(toggle());
    await user.keyboard("{Escape}");
    first.release();
    await screen.findByRole("dialog", { name: "Share this lesson" });

    const retry = hold("put");
    await user.click(toggle());
    await waitFor(() => expect(retry.seen.requests).toBe(1));
    expect(toggle().checked).toBe(true); // the card is still there while saving

    retry.release();
    await waitFor(() => expect(reachable(copyButton())).toBe(true));
    expect(card()).toBeTruthy();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("still shows a change being saved after closing and opening again, and stays closed when it works", async () => {
    const { user } = await openCard({ db: sharedAlready() });
    const { seen, release } = hold("delete");
    const share = screen.getByRole("button", { name: "Share" });
    await user.click(toggle());
    await user.keyboard("{Escape}");
    await user.click(share);

    expect(toggle().checked).toBe(false);
    await user.click(toggle());
    expect(toggle().checked).toBe(false);
    await navigator.clipboard.writeText("something else");
    await user.click(copyButton()!);
    expect(await navigator.clipboard.readText()).toBe("something else");

    await user.keyboard("{Escape}");
    onTestFinished(() => server.events.removeAllListeners());
    const answered = new Promise<void>((resolve) =>
      server.events.on("response:mocked", ({ request }) => {
        if (request.method === "DELETE") resolve();
      }),
    );
    release();
    await answered;
    await act(() => new Promise((resolve) => setTimeout(resolve, 100))); // for the page to take the answer in
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(seen.requests).toBe(1);
  });

  it("can share a lesson while its quiz is being made (S3-AC29)", async () => {
    const db = createDb();
    stored(db).status = "GENERATING_QUIZ";
    const { user } = renderRoutes(routes, { url: DIALOGUE, db });
    const share = await shareButton();
    expect(share.disabled).toBe(false);
    await user.click(share);
    await user.click(toggle());
    await waitFor(() => expect(linkField()?.value).toBe(linkTo(stored(db).shareToken)));
    expect(reachable(copyButton())).toBe(true);
  });

  it("closes on Done and on Escape, and gives the focus back to Share", async () => {
    const { user } = await openCard();
    const share = screen.getByRole("button", { name: "Share" });
    await user.click(within(card()).getByRole("button", { name: "Done" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(share);

    await user.click(share);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(share);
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

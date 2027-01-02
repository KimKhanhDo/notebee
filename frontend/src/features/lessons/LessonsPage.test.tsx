// @vitest-environment jsdom
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it, onTestFinished } from "vitest";
import { HTTP_STATUS } from "../../constants/http";
import { createDb, FRIEND, KIM } from "../../mocks/db";
import { routes as appRoutes } from "../../routes";
import { dbWithExtraLessons } from "../../test/extraLessons";
import { origin, renderRoutes, server } from "../../test/render";
import { sharedDb, shareWith } from "../../test/share";
import { LessonsPage } from "./LessonsPage";

const routes = [
  { path: "/lessons", element: <LessonsPage /> },
  { path: "/lessons/:id", element: <p>Lesson page</p> },
  { path: "/lessons/new", element: <p>Add lesson page</p> },
];

const cardTitles = () => screen.getAllByRole("article").map((a) => within(a).getByRole("heading").textContent);
const card = (title: string) => screen.getByRole("article", { name: title });
const searchBox = () => screen.getByRole<HTMLInputElement>("searchbox", { name: "Search" });
const waitForTitles = (titles: string[]) => waitFor(() => expect(cardTitles()).toEqual(titles));
type User = ReturnType<typeof renderRoutes>["user"];
const openFilter = async (user: User, name: "Topic" | "Series") => {
  const group = await screen.findByRole("group", { name });
  const toggle = within(group).getByRole("button");
  if (toggle.getAttribute("aria-expanded") !== "true") await user.click(toggle);
  return group;
};
const choose = async (user: User, name: "Topic" | "Series", option: string) =>
  user.click(await within(await openFilter(user, name)).findByRole("radio", { name: option }));

const FACES = "Faces in everyday things";
const VERBS = "Everyday phrasal verbs";
const GARDEN = "A garden for all ages";

describe("S1 Lessons", () => {
  it("shows a row per lesson, newest first, with date and description", async () => {
    renderRoutes(routes, { url: "/lessons" });
    await waitForTitles([FACES, VERBS, GARDEN]);
    expect(within(card(GARDEN)).getByText(/^20 Nov/)).toBeTruthy();
    expect(within(card(GARDEN)).getByText(/What happens when students and their retired neighbours/)).toBeTruthy();
  });

  it("tags a lesson whose latest run is fully answered as Completed, with no score", async () => {
    renderRoutes(routes, { url: "/lessons" });
    await waitForTitles([FACES, VERBS, GARDEN]);
    expect(within(card(GARDEN)).getByText("Completed")).toBeTruthy();
    expect(within(card(GARDEN)).queryByText(/%/)).toBeNull();
  });

  it("shows no tag on a ready lesson never quizzed", async () => {
    renderRoutes(routes, { url: "/lessons", db: sharedDb(), as: FRIEND }); // Kim has a run of every READY fixture lesson
    await waitForTitles([FACES, VERBS, GARDEN]);
    expect(within(card(VERBS)).queryByText(/Completed|%|No quiz yet/)).toBeNull();
  });

  it("shows No quiz yet while the quiz is made and after it failed", async () => {
    const db = createDb();
    db.lessons.find((l) => l.id === "les_003")!.status = "GENERATING_QUIZ";
    renderRoutes(routes, { url: "/lessons", db });
    await waitForTitles([FACES, VERBS, GARDEN]);
    expect(within(card(FACES)).getByText("No quiz yet")).toBeTruthy(); // FAILED
    expect(within(card(VERBS)).getByText("No quiz yet")).toBeTruthy(); // GENERATING_QUIZ
    expect(within(card(GARDEN)).queryByText("No quiz yet")).toBeNull(); // READY
    expect(screen.queryByText(/Creating quiz|Quiz failed/)).toBeNull();
  });

  it("drops No quiz yet by itself once the quiz is ready", async () => {
    const db = createDb();
    const lesson = db.lessons.find((l) => l.id === "les_003")!;
    lesson.status = "GENERATING_QUIZ";
    renderRoutes(routes, { url: "/lessons", db });
    await waitForTitles([FACES, VERBS, GARDEN]);
    expect(within(card(VERBS)).getByText("No quiz yet")).toBeTruthy();
    lesson.status = "READY";
    await waitFor(() => expect(within(card(VERBS)).queryByText("No quiz yet")).toBeNull(), { timeout: 4000 });
  });

  it("shows the last score after a new run is left halfway", async () => {
    const db = createDb();
    const at = new Date().toISOString();
    db.sessions.push({
      id: "ses_new",
      userId: "user_kim",
      lessonId: "les_001",
      mode: "MULTIPLE_CHOICE",
      questionCount: 30,
      questionIds: [], // not read here
      startedAt: at,
    });
    db.attempts.push({
      id: "att_new",
      userId: "user_kim",
      sessionId: "ses_new",
      questionId: "q_001_01_fill",
      vocabId: "voc_001_01",
      questionType: "FILL_TYPING",
      userAnswer: "x",
      correct: false,
      answeredAt: at,
    });
    renderRoutes(routes, { url: "/lessons", db });
    await waitFor(() => expect(within(card(GARDEN)).getByText("Last score 0%")).toBeTruthy());
  });

  it("searches after typing pauses and keeps the search in the URL", async () => {
    const { user, router } = renderRoutes(routes, { url: "/lessons" });
    await waitForTitles([FACES, VERBS, GARDEN]);
    await user.type(searchBox(), "faces");
    await waitForTitles([FACES]);
    expect(router.state.location.search).toBe("?q=faces");
  });

  it("does not search topics: they have their own filter", async () => {
    const { user } = renderRoutes(routes, { url: "/lessons" });
    await waitForTitles([FACES, VERBS, GARDEN]);
    await user.type(searchBox(), "brain"); // a topic of "Faces in everyday things"
    expect(await screen.findByText(/^No lessons match/)).toBeTruthy();
  });

  it("does not search vocabulary", async () => {
    const { user } = renderRoutes(routes, { url: "/lessons" });
    await waitForTitles([FACES, VERBS, GARDEN]);
    await user.type(searchBox(), "put off"); // a word in "Everyday phrasal verbs"
    expect(await screen.findByText(/^No lessons match/)).toBeTruthy();
  });

  it("a search that finds nothing names it, and Clear search brings the list back (S1-AC16)", async () => {
    const { user, router } = renderRoutes(routes, { url: "/lessons" });
    await waitForTitles([FACES, VERBS, GARDEN]);
    await user.type(searchBox(), "zzzq");
    const line = await screen.findByText(/^No lessons match/);
    expect(line.textContent).toBe('No lessons match "zzzq". Clear search');
    await user.click(within(line).getByRole("button", { name: "Clear search" }));
    await waitForTitles([FACES, VERBS, GARDEN]);
    expect(searchBox().value).toBe("");
    expect(router.state.location.search).toBe("");
  });

  it("with a filter on too, the line says so, and Clear search keeps the filter (S1-AC16)", async () => {
    const { user, router } = renderRoutes(routes, { url: "/lessons?level=EASY" });
    await waitForTitles([VERBS]);
    await user.type(searchBox(), "zzzq");
    const line = await screen.findByText(/^No lessons match/);
    expect(line.textContent).toBe('No lessons match "zzzq" with these filters. Clear search');
    await user.click(within(line).getByRole("button", { name: "Clear search" }));
    await waitForTitles([VERBS]);
    expect(router.state.location.search).toBe("?level=EASY");
  });

  it("filters alone that find nothing keep the old line, with no Clear search", async () => {
    renderRoutes(routes, { url: "/lessons?topic=Science&series=6+Minute+English" });
    expect(await screen.findByText("No lessons match these filters.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Clear search" })).toBeNull();
  });

  it("filters by level, topic and series, and clears them", async () => {
    const { user, router } = renderRoutes(routes, { url: "/lessons" });
    await waitForTitles([FACES, VERBS, GARDEN]);

    await user.click(screen.getByRole("radio", { name: "Easy" }));
    await waitForTitles([VERBS]);
    await user.click(screen.getByRole("radio", { name: "All levels" }));

    await choose(user, "Topic", "Science");
    await waitForTitles([FACES]);

    await choose(user, "Series", "Two Cups of Tea");
    await screen.findByText(/No lessons match/); // Science + Two Cups of Tea: nothing

    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(document.activeElement).toBe(screen.getByRole("radio", { name: "All" }));
    // At once: the old empty result must not read as an empty library.
    expect(screen.queryByText(/No lessons yet/)).toBeNull();
    await waitForTitles([FACES, VERBS, GARDEN]);
    expect(router.state.location.search).toBe("");
  });

  it("swaps the list without flashing: the old rows or note stay until the new ones arrive", async () => {
    const { user } = renderRoutes(routes, { url: "/lessons" });
    await waitForTitles([FACES, VERBS, GARDEN]);
    const seen = new Set<string>();
    const look = () => {
      const text = document.body.textContent ?? "";
      if (/Loading/.test(text)) seen.add("Loading");
      if (/No lessons yet/.test(text)) seen.add("No lessons yet");
      if (!screen.queryByRole("list", { name: "Lesson list" }) && !/No lessons match/.test(text)) seen.add("blank");
    };
    const watch = new MutationObserver(look);
    watch.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true });

    await user.click(screen.getByRole("radio", { name: "Easy" }));
    await waitForTitles([VERBS]);
    await choose(user, "Topic", "Science"); // Easy + Science: nothing
    await screen.findByText(/No lessons match/);
    await user.click(screen.getByRole("radio", { name: "All levels" }));
    await waitForTitles([FACES]);
    await user.click(screen.getByRole("radio", { name: "Easy" }));
    await screen.findByText(/No lessons match/);
    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    await waitForTitles([FACES, VERBS, GARDEN]);

    watch.disconnect();
    expect([...seen]).toEqual([]);
  });

  it("Clear filters also clears search text that has not been applied yet", async () => {
    const { user, router } = renderRoutes(routes, { url: "/lessons?level=EASY" });
    await waitForTitles([VERBS]);
    const box = searchBox();
    await user.type(box, "fa");
    await user.click(screen.getByRole("button", { name: "Clear filters" })); // within the 300 ms
    expect(box.value).toBe("");
    await new Promise((r) => setTimeout(r, 400)); // past the search delay
    expect(router.state.location.search).toBe("");
  });

  it("Back after the first search returns to the full list", async () => {
    const { user, router } = renderRoutes(routes, { url: "/lessons" });
    await waitForTitles([FACES, VERBS, GARDEN]);
    await user.type(searchBox(), "faces");
    await waitForTitles([FACES]);
    await router.navigate(-1);
    await waitForTitles([FACES, VERBS, GARDEN]);
    // An effect clears the box just after the cached list shows.
    await waitFor(() => expect(searchBox().value).toBe(""));
  });

  it("matches a topic from the URL regardless of case, without a duplicate option", async () => {
    const { user } = renderRoutes(routes, { url: "/lessons?topic=family" });
    await waitForTitles([GARDEN]);
    await within(await openFilter(user, "Topic")).findByRole("radio", { name: "Science" }); // waits for the suggestions
    expect(screen.getByRole<HTMLInputElement>("radio", { name: "Family" }).checked).toBe(true);
    expect(screen.getAllByRole("radio", { name: /^family$/i })).toHaveLength(1);
  });

  it("restores filters from the URL, e.g. after Back or reload", async () => {
    const { user } = renderRoutes(routes, { url: "/lessons?topic=Family" });
    await waitForTitles([GARDEN]);
    const topic = await openFilter(user, "Topic");
    expect((await within(topic).findByRole<HTMLInputElement>("radio", { name: "Family" })).checked).toBe(true);
  });

  it("names each row link by its title and reads the date, status and description after it", async () => {
    renderRoutes(routes, { url: "/lessons" });
    await waitForTitles([FACES, VERBS, GARDEN]);
    const link = screen.getByRole("link", { name: GARDEN });
    expect(
      link
        .getAttribute("aria-describedby")
        ?.split(" ")
        .map((id) => document.getElementById(id)?.textContent),
    ).toEqual([
      expect.stringMatching(/^\d+ \w+/),
      "Completed",
      expect.stringMatching(/^What happens when students and their retired neighbours/),
    ]);
  });

  it("opens a lesson from its row", async () => {
    const { user, router } = renderRoutes(routes, { url: "/lessons" });
    await waitForTitles([FACES, VERBS, GARDEN]);
    await user.click(screen.getByRole("link", { name: FACES }));
    expect(router.state.location.pathname).toBe("/lessons/les_002");
  });

  it("invites adding a first lesson when the library is empty", async () => {
    const db = createDb([]);
    renderRoutes(routes, { url: "/lessons", db });
    expect(await screen.findByText(/No lessons yet/)).toBeTruthy();
    expect(await screen.findAllByRole("link", { name: "Add lesson" })).toHaveLength(3);
  });

  // jsdom has no screen width, so the button for a phone and the one for a laptop are both there.
  it("has an Add lesson button for a phone and one for a laptop, both opening S2 (S1-AC9)", async () => {
    const { user, router } = renderRoutes(routes, { url: "/lessons" });
    const links = await screen.findAllByRole("link", { name: "Add lesson" });
    expect(links.map((l) => l.getAttribute("href"))).toEqual(["/lessons/new", "/lessons/new"]);
    await user.click(links[0]);
    expect(router.state.location.pathname).toBe("/lessons/new");
  });

  it("shows an error with Try again when the list fails to load", async () => {
    const fail = http.get(
      `${origin}/api/lessons`,
      () => HttpResponse.json({ message: "Server is down" }, { status: HTTP_STATUS.INTERNAL_SERVER_ERROR }),
      {
        once: true,
      },
    );
    const { user } = renderRoutes(routes, { url: "/lessons", overrides: [fail] });
    expect((await screen.findByRole("alert")).textContent).toContain("Server is down");
    await user.click(screen.getByRole("button", { name: "Try again" }));
    await waitForTitles([FACES, VERBS, GARDEN]);
  });
});

describe("S1 Lessons, own and shared", () => {
  // Kim sees one lesson of Minh's, one of her own that she shares and one private one.
  function mixedDb() {
    const db = createDb();
    db.lessons.find((l) => l.id === "les_001")!.ownerId = FRIEND;
    shareWith(db, KIM, "les_001");
    db.lessons.find((l) => l.id === "les_002")!.shareToken = "share_faces";
    return db;
  }
  const whose = (name: "All" | "Mine" | "Shared with me") =>
    within(screen.getByRole("group", { name: "Lessons" })).getByRole<HTMLInputElement>("radio", { name });

  it("shows Mine, Shared with me or All, chosen above the levels and kept in the address (S1-AC17)", async () => {
    const { user, router } = renderRoutes(routes, { url: "/lessons", db: mixedDb() });
    await waitForTitles([FACES, VERBS, GARDEN]);
    expect(whose("All").checked).toBe(true);
    const levels = screen.getByRole("group", { name: "Level" });
    expect(whose("All").compareDocumentPosition(levels) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    await user.click(whose("Mine"));
    await waitForTitles([FACES, VERBS]);
    expect(router.state.location.search).toBe("?whose=MINE");

    await user.click(whose("Shared with me"));
    await waitForTitles([GARDEN]);
    expect(router.state.location.search).toBe("?whose=SHARED_WITH_ME");

    await user.click(whose("All"));
    await waitForTitles([FACES, VERBS, GARDEN]);
    expect(router.state.location.search).toBe("");
  });

  it("lists only the topics and series of the chosen lessons", async () => {
    const { user } = renderRoutes(routes, { url: "/lessons?whose=SHARED_WITH_ME", db: mixedDb() });
    await waitForTitles([GARDEN]);
    const names = (group: HTMLElement) =>
      within(group)
        .getAllByRole<HTMLInputElement>("radio")
        .map((r) => r.labels?.[0]?.textContent);

    const topic = await openFilter(user, "Topic");
    await within(topic).findByRole("radio", { name: "Society" });
    expect(names(topic)).toEqual(["All topics", "Family", "Society"]);

    const series = await openFilter(user, "Series");
    await within(series).findByRole("radio", { name: "Two Cups of Tea" });
    expect(names(series)).toEqual(["All series", "Two Cups of Tea"]);
  });

  it("marks a friend's lesson and an own shared one, and leaves a private one plain (S1-AC11)", async () => {
    renderRoutes(routes, { url: "/lessons", db: mixedDb() });
    await waitForTitles([FACES, VERBS, GARDEN]); // each title is still the heading alone
    expect(within(card(GARDEN)).getByText("Shared by Minh")).toBeTruthy();
    expect(within(card(GARDEN)).queryByText("shared by link")).toBeNull();
    expect(within(card(FACES)).getByText("shared by link")).toBeTruthy();
    expect(within(card(FACES)).queryByText(/Shared by/)).toBeNull();
    expect(within(card(VERBS)).queryByText(/shared by/i)).toBeNull();

    const described = (title: string) =>
      screen
        .getByRole("link", { name: title })
        .getAttribute("aria-describedby")
        ?.split(" ")
        .map((id) => document.getElementById(id)?.textContent);
    const date = expect.stringMatching(/^\d+ \w+/);
    const description = expect.any(String);
    expect(described(GARDEN)).toEqual([date, "Shared by Minh", "Completed", description]);
    expect(described(FACES)).toEqual([date, "shared by link", "No quiz yet", description]);
  });
});

describe("S1 Lessons, pages and the topic list", () => {
  const bigDb = () => dbWithExtraLessons(17); // 20 lessons with the fixtures
  const rows = () => screen.getAllByRole("article");
  const currentPage = () =>
    within(screen.getByRole("navigation", { name: "Pages" }))
      .getAllByRole("button", { current: "page" })
      .map((b) => b.getAttribute("aria-label"));
  const pageInAddress = (router: ReturnType<typeof renderRoutes>["router"]) =>
    new URLSearchParams(router.state.location.search).get("page");
  // Keeps the request for one page waiting until release() is called, then lets the mock API answer it.
  function holdPage(page: number) {
    let release = () => {};
    const gate = new Promise<void>((resolve) => (release = resolve));
    const held = http.get(`${origin}/api/lessons`, async ({ request }) => {
      if (new URL(request.url).searchParams.get("page") === String(page)) await gate;
    });
    return { held, release: () => release() };
  }

  it("shows 8 lessons a page, numbered on from page to page", async () => {
    const { user, router } = renderRoutes(routes, { url: "/lessons", db: bigDb() });
    await waitFor(() => expect(rows()).toHaveLength(8));
    expect(screen.getByText("1-8 of 20 lessons")).toBeTruthy();
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Previous page" }).disabled).toBe(true);

    await user.click(screen.getByRole("button", { name: "Next page" }));
    expect(router.state.location.search).toBe("?page=2");
    expect(await screen.findByText("9-16 of 20 lessons")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Page 2" }).getAttribute("aria-current")).toBe("page");

    await user.click(screen.getByRole("button", { name: "Page 3" }));
    expect(await screen.findByText("17-20 of 20 lessons")).toBeTruthy();
    expect(rows()).toHaveLength(4);
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Next page" }).disabled).toBe(true);
  });

  it("has the next page ready before it is asked for, so Next shows it at once", async () => {
    const answered: (string | null)[] = [];
    onTestFinished(() => server.events.removeAllListeners());
    server.events.on("response:mocked", ({ request }) => {
      answered.push(new URL(request.url).searchParams.get("page"));
    });
    const { user } = renderRoutes(routes, { url: "/lessons", db: bigDb() });
    expect(await screen.findByText("1-8 of 20 lessons")).toBeTruthy();
    await waitFor(() => expect(answered).toContain("2")); // with nothing pressed

    const second = holdPage(2);
    server.use(second.held); // from here on, page 2 gets no answer
    await user.click(screen.getByRole("button", { name: "Next page" }));
    expect(await screen.findByText("9-16 of 20 lessons")).toBeTruthy();
    expect(cardTitles()).toEqual(Array.from({ length: 8 }, (_, i) => `Extra lesson ${12 - i}`));
    second.release();
  });

  it("goes back to page 1 when a filter changes", async () => {
    const { user, router } = renderRoutes(routes, { url: "/lessons?page=2", db: bigDb() });
    await waitFor(() => expect(screen.getByText("9-16 of 20 lessons")).toBeTruthy());
    await user.click(screen.getByRole("radio", { name: "Medium" }));
    await waitFor(() => expect(router.state.location.search).toBe("?level=MEDIUM"));
  });

  it("keeps the rows, their numbers and the circled page until the next page arrives (S1-AC15)", async () => {
    const third = holdPage(3);
    const { user } = renderRoutes(routes, { url: "/lessons", db: bigDb(), overrides: [third.held] });
    expect(await screen.findByText("1-8 of 20 lessons")).toBeTruthy();
    const before = cardTitles();

    await user.click(screen.getByRole("button", { name: "Page 3" }));
    expect(screen.getByText("1-8 of 20 lessons")).toBeTruthy();
    expect(cardTitles()).toEqual(before);
    expect(within(rows()[0]).getByText("1")).toBeTruthy();
    expect(currentPage()).toEqual(["Page 1"]);

    third.release();
    expect(await screen.findByText("17-20 of 20 lessons")).toBeTruthy();
    expect(rows()).toHaveLength(4);
    expect(within(rows()[0]).getByText("17")).toBeTruthy();
    expect(currentPage()).toEqual(["Page 3"]);
  });

  it("shows a page that fails to load as a message, with no rows of another, and Try again brings it", async () => {
    let hasFailed = false;
    const failOnce = http.get(`${origin}/api/lessons`, ({ request }) => {
      if (hasFailed || new URL(request.url).searchParams.get("page") !== "3") return;
      hasFailed = true;
      return HttpResponse.json({ message: "Server is down" }, { status: HTTP_STATUS.INTERNAL_SERVER_ERROR });
    });
    const { user } = renderRoutes(routes, { url: "/lessons", db: bigDb(), overrides: [failOnce] });
    expect(await screen.findByText("1-8 of 20 lessons")).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "Page 3" }));
    expect((await screen.findByRole("alert")).textContent).toContain("Server is down");
    expect(screen.queryAllByRole("article")).toEqual([]);

    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("17-20 of 20 lessons")).toBeTruthy();
    expect(rows()).toHaveLength(4);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("goes from a page past the last one to the last page, and the address says so (S1-AC13)", async () => {
    const third = holdPage(3);
    // 18 of the 20 lessons are Medium.
    const { router } = renderRoutes(routes, {
      url: "/lessons?level=MEDIUM&page=9",
      db: bigDb(),
      overrides: [third.held],
    });
    const wrongNotes: string[] = [];
    const watch = new MutationObserver(() => {
      const note = /No lessons (yet|match)/.exec(document.body.textContent ?? "");
      if (note) wrongNotes.push(note[0]);
    });
    watch.observe(document.body, { subtree: true, childList: true, characterData: true });

    await waitFor(() => expect(pageInAddress(router)).toBe("3"));
    expect(screen.getByText("Loading...")).toBeTruthy();
    third.release();
    expect(await screen.findByText("17-18 of 18 lessons")).toBeTruthy();
    expect(router.state.location.search).toContain("level=MEDIUM");
    watch.disconnect();
    expect(wrongNotes).toEqual([]);
  });

  it("keeps the rows on screen on the way to the last page, and Back skips the page past it", async () => {
    const third = holdPage(3);
    const { router } = renderRoutes(routes, { url: "/lessons", db: bigDb(), overrides: [third.held] });
    expect(await screen.findByText("1-8 of 20 lessons")).toBeTruthy();

    await act(() => router.navigate("/lessons?page=9")); // an old link
    await waitFor(() => expect(pageInAddress(router)).toBe("3"));
    expect(screen.getByText("1-8 of 20 lessons")).toBeTruthy();
    expect(rows()).toHaveLength(8);

    third.release();
    expect(await screen.findByText("17-20 of 20 lessons")).toBeTruthy();
    await act(() => router.navigate(-1));
    expect(router.state.location.search).toBe("");
  });

  it("stays on a page once past the last one, after another lesson has filled it (S1-AC15)", async () => {
    const db = bigDb();
    const [another] = db.lessons.splice(16); // 16 lessons are left: two full pages
    const { user, router } = renderRoutes(routes, { url: "/lessons?page=3", db });
    expect(await screen.findByText("9-16 of 16 lessons")).toBeTruthy();
    db.lessons.push(another); // as if added in another tab
    await user.click(screen.getByRole("button", { name: "Page 1" }));
    expect(await screen.findByText("1-8 of 17 lessons")).toBeTruthy();
    const before = cardTitles();
    const third = holdPage(3);
    server.use(third.held);

    await user.click(screen.getByRole("button", { name: "Page 3" }));
    expect(router.state.location.search).toBe("?page=3");
    expect(cardTitles()).toEqual(before);
    expect(currentPage()).toEqual(["Page 1"]);

    third.release();
    await waitForTitles(["Extra lesson 1"]);
    expect(currentPage()).toEqual(["Page 3"]);
    expect(router.state.location.search).toBe("?page=3");
  });

  it('says "No lessons yet" to a learner with no lessons, also on page 2, and leaves the address', async () => {
    const { router } = renderRoutes(routes, { url: "/lessons?page=2", db: createDb([]) });
    expect(await screen.findByText(/No lessons yet/)).toBeTruthy();
    expect(router.state.location.search).toBe("?page=2");
  });

  it("shows no page buttons when everything fits on one page", async () => {
    renderRoutes(routes, { url: "/lessons" });
    await waitForTitles([FACES, VERBS, GARDEN]);
    expect(screen.getByText("1-3 of 3 lessons")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Next page" })).toBeNull();
  });

  it("lists every topic in a drop-down list that shows the choice and closes after it", async () => {
    const { user } = renderRoutes(routes, { url: "/lessons" });
    const topic = await screen.findByRole("group", { name: "Topic" });
    expect(within(topic).queryByRole("radio")).toBeNull();
    await openFilter(user, "Topic");
    await within(topic).findByRole("radio", { name: "Society" });
    expect(within(topic).getAllByRole("radio")).toHaveLength(6); // All topics and the 5 topics
    await user.click(within(topic).getByRole("radio", { name: "Society" }));
    expect(within(topic).queryByRole("radio")).toBeNull();
    expect(within(topic).getByRole("button", { name: "Society" })).toBe(document.activeElement);
  });

  it("keeps the list open while the arrow keys move the choice, and closes it with Escape", async () => {
    const { user, router } = renderRoutes(routes, { url: "/lessons" });
    const series = await openFilter(user, "Series");
    await within(series).findByRole("radio", { name: "Two Cups of Tea" });
    expect(document.activeElement).toBe(within(series).getByRole("radio", { name: "All series" }));
    // An arrow key: a click of detail 0. user-event cannot walk radios in jsdom.
    fireEvent.click(within(series).getByRole("radio", { name: "Two Cups of Tea" }), { detail: 0 });
    await waitFor(() => expect(router.state.location.search).toBe("?series=Two+Cups+of+Tea"));
    expect(within(series).getByRole("radio", { name: "Two Cups of Tea" })).toBeTruthy();
    await user.keyboard("{Escape}");
    expect(within(series).queryByRole("radio")).toBeNull();
    expect(document.activeElement).toBe(within(series).getByRole("button", { name: "Two Cups of Tea" }));
  });

  it("closes the drop-down list on a press outside it, and on Enter back to its button", async () => {
    const { user } = renderRoutes(routes, { url: "/lessons" });
    const series = await openFilter(user, "Series");
    await within(series).findByRole("radio", { name: "Two Cups of Tea" });
    await user.click(screen.getByRole("heading", { name: "Lessons", level: 1 }));
    expect(within(series).queryByRole("radio")).toBeNull();
    await openFilter(user, "Series");
    await user.keyboard("{Enter}");
    expect(within(series).queryByRole("radio")).toBeNull();
    expect(document.activeElement).toBe(within(series).getByRole("button", { name: "All series" }));
  });

  it("keeps the list open on a press on its own padding, and still closes it with Escape (S1-AC14)", async () => {
    // The real layout: its <main> can take the focus, which such a press gives it.
    const { user } = renderRoutes(appRoutes, { url: "/lessons" });
    const topic = await openFilter(user, "Topic");
    await within(topic).findByRole("radio", { name: "Society" });
    const toggle = within(topic).getByRole("button");
    await user.click(document.getElementById(toggle.getAttribute("aria-controls")!)!);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    await user.keyboard("{Escape}");
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(toggle);
  });

  it("shows a chosen topic from the address on the closed list, and checks it inside", async () => {
    const { user } = renderRoutes(routes, { url: "/lessons?topic=Society" });
    const topic = await screen.findByRole("group", { name: "Topic" });
    await within(topic).findByRole("button", { name: "Society" });
    await openFilter(user, "Topic");
    expect(within(topic).getByRole<HTMLInputElement>("radio", { name: "Society" }).checked).toBe(true);
  });
});

describe("S1 Lessons, as a friend", () => {
  it("offers Add lesson to a learner with no lesson yet", async () => {
    renderRoutes(routes, { url: "/lessons", as: FRIEND });
    expect(await screen.findByText(/No lessons yet/)).toBeTruthy();
    expect(await screen.findAllByRole("link", { name: "Add lesson" })).toHaveLength(3);
  });

  it("lists in the Topic filter the topics of lessons shared with them, and no private ones", async () => {
    const db = createDb();
    shareWith(db, FRIEND, "les_001");
    const { user } = renderRoutes(routes, { url: "/lessons", db, as: FRIEND });
    await waitForTitles([GARDEN]);
    const topic = await openFilter(user, "Topic");
    expect(await within(topic).findByRole("radio", { name: "Society" })).toBeTruthy();
    expect(within(topic).queryByRole("radio", { name: "Daily life" })).toBeNull();
  });

  it("shows no status or score from Kim's runs", async () => {
    renderRoutes(routes, { url: "/lessons", db: sharedDb(), as: FRIEND });
    await waitForTitles([FACES, VERBS, GARDEN]);
    expect(within(card(GARDEN)).queryByText(/Completed|%/)).toBeNull(); // Kim finished a run here
  });

  it("scores a lesson from their own run", async () => {
    const db = sharedDb();
    const at = new Date().toISOString();
    const session = { ...db.sessions[0], id: "ses_friend", userId: FRIEND, startedAt: at };
    db.sessions.push(session);
    db.attempts.push({
      ...db.attempts[0],
      id: "att_friend",
      sessionId: session.id,
      userId: FRIEND,
      correct: true,
      answeredAt: at,
    });
    renderRoutes(routes, { url: "/lessons", db, as: FRIEND });
    await waitFor(() => expect(within(card(GARDEN)).getByText("Last score 100%")).toBeTruthy());
  });
});

// Runs in the test. What every picture needs so that it comes out the same each time: a fixed clock,
// seeded randomness, nothing from outside, and a page that has finished loading.
import { readFile, writeFile } from "node:fs/promises";
import { expect, test as base, type Locator, type Page } from "@playwright/test";
import type { QuizRun } from "../src/types";
import type * as Scenes from "./scenes";
import type { Scene } from "./scenes";

export { expect };

const NOW = "2026-11-25T20:00:00+11:00"; // the day of the last mock answer
const SCENES = "/screenshots/scenes.ts"; // as Vite serves it
// Black like a player before it plays; a page with no colour of its own is painted white in dark mode.
const VIDEO_STAND_IN = '<!doctype html><title>Video</title><body style="background:#000">';

// What the script below keeps on the page, for the test to read.
interface Watched {
  pending: number; // requests to the app not answered yet
  outside: string[]; // every address outside this machine that the page asked for
  run?: QuizRun; // the last quiz or review run started, so a test can answer it
}

declare global {
  interface Window {
    shots: Watched;
  }
}

// Goes in before the page's own scripts.
function prepare() {
  const shots: Watched = { pending: 0, outside: [] };
  window.shots = shots;

  // Math.random, seeded (mulberry32). Not a constant: MSW makes request ids from it.
  let state = 0;
  const reseed = () => (state = 20261125);
  reseed();
  Math.random = () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  // The seed starts again when a run is requested and again when it arrives, so one request or
  // render more or less does not change the questions or the order of the options.
  const realFetch = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const url = input instanceof Request ? input.url : String(input);
    const run = init?.method === "POST" && /\/api\/(lessons\/[^/]+\/quiz|review)$/.test(url);
    if (run) reseed();
    shots.pending++;
    try {
      const response = await realFetch(input, init);
      if (run && response.ok) shots.run = await response.clone().json();
      return response;
    } finally {
      shots.pending--;
      if (run) reseed();
    }
  };

  new PerformanceObserver((list) => {
    for (const { name } of list.getEntries())
      if (/^(https?|wss?):/.test(name) && new URL(name).hostname !== "localhost") shots.outside.push(name);
  }).observe({ type: "resource", buffered: true });

  // A real iPhone can speak, so it shows the speaker button on words; a test browser may not.
  if (!("speechSynthesis" in window)) {
    Object.assign(window, {
      speechSynthesis: { speaking: false, pending: false, speak() {}, cancel() {} },
      SpeechSynthesisUtterance: class {
        lang = "";
      },
    });
  }
}

const isOutside = (url: string) => /^(https?|wss?):/.test(url) && new URL(url).hostname !== "localhost";

export class App {
  constructor(readonly page: Page) {}

  // The mock forgets everything on a reload, so a test opens its address, gives the mock what the
  // picture needs, and signs in: the app then lands on that address.
  async open(path: string, scene: Scene = {}, { signIn = true } = {}) {
    await this.page.goto(path);
    // The app's "reduced motion" rule does not reach inside a progress bar, so its fill would still move.
    await this.page.addStyleTag({ content: "::-webkit-progress-value { transition: none !important; }" });
    const button = this.page.getByRole("button", { name: "Sign in with Google" });
    await expect(button).toBeEnabled();
    await this.page.evaluate(
      async ([url, given]) => {
        const scenes: typeof Scenes = await import(/* @vite-ignore */ url);
        await scenes.swap(given);
      },
      [SCENES, scene] as const,
    );
    if (signIn) await button.click();
  }

  // The page's own main heading, which shows it has arrived.
  heading(name: string | RegExp): Locator {
    return this.page.getByRole("heading", { level: 1, name });
  }

  // The words the last run asks, once it has started.
  async run(): Promise<QuizRun> {
    await expect(this.page.getByRole("article").first()).toBeVisible();
    return this.page.evaluate(() => window.shots.run!);
  }

  // Answers the question at this place in the run, rightly or wrongly.
  async answer(at: number, right: boolean) {
    const question = (await this.run()).questions[at];
    const card = this.page.getByRole("article").nth(at);
    if (question.options?.length) {
      const option = right ? question.answer : question.options.find((o) => o !== question.answer)!;
      await card.getByRole("button", { name: option, exact: true }).click();
    } else {
      const box = card.getByRole("textbox");
      await box.fill(right ? question.answer : "banana");
      await box.press("Enter");
    }
  }

  // `window`: only what is on screen, for a card over the page or a scrolled page; otherwise the whole
  // page. `waiting`: a request is meant to have no answer yet.
  async shot(name: string, { window: onScreen = false, waiting = false } = {}) {
    const { page } = this;
    await page.mouse.move(0, 0); // nothing under the mouse looks hovered
    if (!waiting) await page.waitForFunction(() => window.shots.pending === 0);
    await this.loaded();
    const size = page.viewportSize()!;
    if (!onScreen) await this.wholePage(size);
    await expect(page).toHaveScreenshot(`${name}.png`);
    await this.sameFile(`${name}.png`);
    if (!onScreen) await page.setViewportSize(size);
  }

  // Playwright leaves out the smoothed pixels at the edge of a shape or a letter, so a slightly rounder
  // corner would pass. The same picture from the same browser is the same file, so compare the files too.
  private async sameFile(name: string) {
    const info = base.info();
    const before = await readFile(info.snapshotPath(name, { kind: "screenshot" }));
    const now = await this.page.screenshot({ animations: "disabled", caret: "hide" });
    if (now.equals(before)) return;
    // With these names the report shows the two side by side.
    for (const [which, body] of Object.entries({ expected: before, actual: now })) {
      const path = info.outputPath(name.replace(".png", `-${which}.png`));
      await writeFile(path, body);
      await info.attach(name.replace(".png", `-${which}.png`), { path, contentType: "image/png" });
    }
    throw new Error(`${name} differs from "before" at the edges of shapes or letters.`);
  }

  private async loaded() {
    await this.page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].map((image) => image.decode()));
    });
  }

  // The window is made as tall as the page, or the phone's bottom bar would land in the middle.
  private async wholePage(size: { width: number; height: number }) {
    let height = size.height;
    // The page can change height after the window does, so measure again until it stays.
    await expect(async () => {
      const needed = await this.page.evaluate(() => document.documentElement.scrollHeight);
      const next = Math.max(size.height, needed);
      const same = next === height;
      height = next;
      await this.page.setViewportSize({ width: size.width, height });
      await this.page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
      expect(same).toBe(true);
    }).toPass({ intervals: [50], timeout: 10_000 });
    await this.loaded();
  }
}

export const test = base.extend<{ app: App }>({
  app: async ({ page, context }, provide) => {
    const asked: string[] = [];
    const answered = new Set<string>();
    page.on("request", (request) => {
      if (isOutside(request.url())) asked.push(request.url());
    });
    // Nothing leaves the machine: the video's frame gets a plain page from here, anything else is stopped.
    await context.route(
      (url) => isOutside(url.href),
      async (route) => {
        const url = route.request().url();
        if (!url.startsWith("https://www.youtube.com/embed/")) return route.abort();
        answered.add(url);
        await route.fulfill({ contentType: "text/html", body: VIDEO_STAND_IN });
      },
    );
    await page.clock.setFixedTime(new Date(NOW));
    await page.addInitScript(prepare);

    await provide(new App(page));

    asked.push(...(await page.evaluate(() => window.shots.outside)));
    expect(
      asked.filter((url) => !answered.has(url)),
      "addresses outside this machine that the test did not answer",
    ).toEqual([]);
  },
});

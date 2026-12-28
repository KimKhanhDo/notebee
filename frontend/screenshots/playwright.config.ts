// The screenshot tests: every screen, light and dark, on a laptop and an iPhone, compared pixel for
// pixel with the same screen before this branch. Run with `npm run screenshots`
// (scripts/screenshots.mjs), which takes the "before" pictures and says where they are.
import { defineConfig, devices } from "@playwright/test";

const SITE = "http://localhost:5199";

const set = process.env.SCREENSHOTS_SET;
if (!set) throw new Error("Run the screenshot tests with `npm run screenshots`.");

// Partial raster redraws only what changed in a tile, so the edge of a box can come out one step of a
// colour apart depending on what was on the screen before. A Chromium picture must not depend on that.
const laptop = {
  browserName: "chromium" as const,
  viewport: { width: 1280, height: 800 },
  launchOptions: { args: ["--disable-partial-raster"] },
};
// One picture pixel for each CSS pixel: at the phone's own 3x, a long lesson is taller than the
// biggest picture a browser can make.
const iphone = { ...devices["iPhone 14"], deviceScaleFactor: 1 };

export default defineConfig({
  testDir: ".",
  testMatch: "*.shots.ts", // not ".test.ts", so that Vitest does not pick them up
  snapshotPathTemplate: `{testDir}/pictures/${set}/{projectName}/{arg}{ext}`,
  outputDir: "../test-results",
  reporter: [["list"], ["html", { open: "never", outputFolder: "../playwright-report" }]],
  fullyParallel: true,
  workers: process.env.CI ? 4 : 6,
  forbidOnly: !!process.env.CI,
  timeout: 90_000,
  expect: {
    timeout: 15_000, // a failed request is tried 4 times, about 7 seconds, before the screen says so
    toHaveScreenshot: { threshold: 0, maxDiffPixels: 0, animations: "disabled", caret: "hide" },
  },
  use: {
    baseURL: SITE,
    timezoneId: "Australia/Melbourne",
    locale: "en-AU",
    contextOptions: { reducedMotion: "reduce" },
  },
  projects: [
    { name: "laptop-light", use: { ...laptop, colorScheme: "light" }, grepInvert: /@phone/ },
    { name: "laptop-dark", use: { ...laptop, colorScheme: "dark" }, grepInvert: /@phone/ },
    { name: "iphone-light", use: { ...iphone, colorScheme: "light" } },
    { name: "iphone-dark", use: { ...iphone, colorScheme: "dark" } },
  ],
  webServer: {
    command: "npx vite --port 5199 --strictPort",
    cwd: process.env.SCREENSHOTS_APP, // the working folder, or the "before" copy of it
    url: SITE,
    env: { VITE_USE_MOCKS: "true" },
  },
});

# Clean-up 1: screenshot tests

**Goal:** pictures of every screen, light and dark, on a laptop and an iPhone, taken of the app before and after a change and compared. Clean-up 2 to 9 use them to prove that the look did not change. Nothing changes for the learner: no file of the app itself (`src/`, `index.html`) changes. **The pictures are never in git** (Kim, 28/12): they are taken again when needed.

**From the docs:** [frontend.md](../docs/standards/frontend.md) "Tests" (Playwright, new pictures in the same pull request) and "For everyone, on every device" (390 px and a laptop, light and dark); [general.md](../docs/standards/general.md) "Tests" (same result every time); the states of each screen in [screens.md](../docs/screens.md), as far as the prototype has them.

## How it works (tried by hand on 28/12: two runs gave identical files on both devices)

- **Before and after, on the same machine.** "Before" is the app at the commit where the branch left `main` (`git merge-base origin/main HEAD`), "after" is the working folder. Both sets are taken by the same browsers on the same machine, so a Mac and GitHub never need to draw the same picture, and no Docker is needed: Playwright's own browsers (`npx playwright install chromium webkit`) are enough.
- "Before" comes from a temporary git worktree outside the project folder, with its own `npm ci` and with this branch's `screenshots/` folder copied in, so both sides take the same pictures. The set is kept in a git-ignored folder under the commit's id plus a hash of `screenshots/`, and used again until either changes. The worktree is always removed.
- Four projects: `laptop-light`, `laptop-dark` (Chromium, 1280 x 800) and `iphone-light`, `iphone-dark` (WebKit, `devices["iPhone 14"]`, 390 px wide, with `deviceScaleFactor: 1`, since a long lesson at 3x is over the browser's picture limit). The theme comes from `colorScheme`. All: time zone Australia/Melbourne, locale en-AU, `reducedMotion: "reduce"`.
- Same result every time: the clock is fixed with `page.clock.setFixedTime` at 2026-11-25T20:00+11:00, the day of the last mock answer; `Math.random` is a seeded generator put in before the page loads (not a constant: MSW makes request ids from it). The seed starts again when a quiz or review run is requested and again when its answer arrives, so one request or render more or less does not change the questions or the order of the options.
- Nothing from outside: the audio lesson's `media.url` becomes a short silent `data:audio/wav` in the test's db, and YouTube's frame gets an empty page from the test. The page's own script notes every address the page asks for outside localhost (resource timing, plus Playwright's request events), and the test fails when one was not answered by the test.
- The mock forgets everything on a reload, so a test opens its address, presses "Sign in with Google" and lands there. Where a picture needs other data, another person, a failure or a request that never ends, the test swaps the mock's handlers in the page before signing in.
- The swap lives in `screenshots/scenes.ts`, which runs in the browser: Vite serves it, so `page.evaluate` can `import("/screenshots/scenes.ts")`. It imports `network` from `virtual:msw`, builds a db with `createDb`, changes it, and calls `network.configure({ handlers: [...own handlers, ...createHandlers(db, "", options)] })`. Its own handlers come first and make one address fail (500), break off (`HttpResponse.error()`), never answer, or answer `{}`, which breaks the page that reads it: `/api/dashboard` for the card beside the sidebar, `/api/auth/sign-in` for the card alone.
- Queries retry 3 times, about 7 seconds in real time, also after a 404. Failure pictures wait up to 15 seconds for their text.
- Two kinds of picture: **whole page** (the window is made as tall as the page first, or the phone's bottom bar lands in the middle) and **window only**, for cards over the page and scrolled pages.
- Comparison is exact: `threshold: 0`, `maxDiffPixels: 0`. If the same app gives different pictures on one machine, find the cause; loosen only to what was measured, and say so in the pull request.

## Changes

- `frontend/screenshots/`: `playwright.config.ts`, `helpers.ts` (runs in the test), `scenes.ts` (runs in the page), one `<screen>.shots.ts` for each screen (this name, so that Vitest does not pick them up). `pictures/` is git-ignored.
- `frontend/scripts/screenshots.mjs`, run by `npm run screenshots`: takes the "before" set when it is missing, then compares the working folder with it. Arguments go on to Playwright, for example to run one screen. Says plainly what to do when the browsers are not installed.
- `package.json`, `tsconfig.json` (type-check the new folder), `.prettierignore` and `.gitignore` (reports).
- `.github/workflows/checks.yml`: a "Screenshots" step in the existing `Frontend` job, on pull requests only (on `main` there is nothing to compare with), with the full git history so the "before" commit is there. `timeout-minutes` goes up, to about twice a measured run. When this step fails, the report with the differences is kept as an artifact.
- Docs: `frontend.md` ("Tests": pictures are compared with `main`, not stored; "Before a pull request"), `frontend/CLAUDE.md`, README (how to run it), roadmap, log. How a pull request that changes the look on purpose passes is decided in the first piece that needs it.

## Pictures

| Screen | Pictures |
|---|---|
| S7 | Signed out; signing in; not invited; app cannot be reached; "Could not sign in." with the app's message |
| S5 | With a lesson to continue; "Welcome back" with a running streak and no mistakes; a new learner; loading; failed; the "My progress" (i) open; phone: the Theme card and the "Sign out?" card |
| S1 | The list; a filter drop-down open; filters chosen; no match for a search; empty library; loading; failed; page 2 of a longer list; phone: filters open |
| S2 | Empty form; Transcript; Upload PDF, empty and with a file chosen; Word list; lesson info filled in, with "New topic" open; unreadable link; waiting; someone who may not add lessons |
| S3 | Lesson with video; with audio (its status set to READY in the test's db); without a transcript; no quiz yet (failed); creating the quiz; making new questions, and making them failed; could not load the audio; scrolled, with the jump bar, on the audio lesson; not the owner; not found; failed to load; loading |
| S3 editing | Lesson info, also with a field error; Notes; Words, of a READY and of the FAILED lesson; a word form open; "Add word" open; a word's delete question; "Discard your changes?" |
| S4 | A run just started, in each of the three kinds; right and wrong answers given; a hint open; "Show mistakes", with some and with none; an answer not saved, on its card and at the end; the end of the quiz; "Show answers"; loading; could not start; a run that cannot be opened; no quiz yet; phone: scrolled, with the slim bar |
| S6 | The choices; "Pick lessons" with some ticked; nothing answered yet; loading; failed; a run started; the end of a review |
| Everywhere | The card for a page that broke, beside the sidebar and alone; keyboard focus on a button, a link and a field |

The speaker button on words is hidden when a browser has no `speechSynthesis`. If WebKit on Linux has none, a stub goes in before the page loads, because a real iPhone shows the button.

## Done when

1. `npm run screenshots` passes three times in a row on a Mac with the app unchanged, one of them with a freshly taken "before" set, and passes on GitHub.
2. A one-pixel change to a shared padding, and a change of one colour by one step, each make it fail (tried, then undone).
3. Every row above has its pictures in all four projects ("phone" ones in the two iPhone projects), and each was looked at: right screen, right state, fonts and pictures loaded, nothing cut off.
4. No request leaves the machine during a test.
5. `git status` shows no picture and no worktree is left behind.
6. The other checks pass, and `npm test` does not run the new files.

**No failing tests first:** the piece is itself tests and changes no behaviour. `test-writer` writes them; "Done when" 2 shows that they can fail.

## Not in this piece

Screens that are not built yet (S8, sharing, deleting), hover states, tablet sizes, any fix to the look. A bug seen in a picture is written down for Kim, not fixed here.

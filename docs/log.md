# Work log

How each working session ended, newest first, so the next one can pick up from there. The [roadmap](../plans/roadmap.md) holds the plan and the status of each piece; this page holds what it cannot: what was left half-done, what was learned, and what is waiting for an answer.

Each entry is a few lines: **Done**, **Next**, and **Waiting for Kim** when something is.

## 2/1/2027

- **Done:** the API contract checked against every screen, the AI rules and the mock, before the backend starts. Every screen has the requests it needs. What was missing were rules for rare cases; Kim agreed them, and they are in [api-contract.md](api-contract.md), last line of "Changing the contract".
- **Decided:** Kim also agreed the limits for grammar, study tips, typed answers, names of word groups, source and links; the S2 words for a text or list over the limit with an own AI key; and Screens 9 as a new piece before Backend 1.
- **Decided:** no backups of the database for now, because the app is too small to need them. A learner cannot delete their own account in the app: they ask the admin.
- **Decided:** "Create quiz" after a failed quiz works 10 times a day at most without an own AI key.
- **Done:** Screens 9, cut down with Kim to what a learner sees: messages after 10 tries a day, length limits, longer lessons with an own AI key, new questions for 50 words at a time. Checked in Chrome at 1280 px (light) and 390 px (dark); not in Safari or on an iPhone.
  - **Decided:** the rules only the server carries out moved to Backend 2 to 5, so that they are not built twice. api-contract.md, "Changing the contract", lists what the mock does not follow yet.
  - **Decided:** Kim agreed that a box stops taking characters at its limit, and the words of the red line under the word list. Both are in screens.md.
- **Done:** Backend 1. `docker compose up --build` starts the server and PostgreSQL, and `/health` says whether they reach each other. Every failure answers in the contract's shape, and the log has one line per request. Tried from nothing on a Mac: 31 seconds the first time, 6 after that, and the server recovers by itself when the database restarts.
  - **Changed for every pull request:** GitHub runs the checks of the frontend only when the change can affect the frontend, and the same for the backend. The links in the docs are always checked. Look at the first pull request that changes one side only: the skipping has not been seen on GitHub yet.
  - **Decided:** Fastify, Zod and TypeORM (ADR 0012). The requests about AI use and the own AI key had no piece: the free lessons left are in Backend 3, saving and removing a key in Backend 8.
  - **For Backend 2:** there are no tables yet. It brings the first one, with migrations, a database of its own for the tests, the decorator settings of TypeScript (tried: they work with TypeORM and Vitest), names for tables and columns, and a check of real answers against `openapi.yaml`. The role hook lets the test writer change `frontend/src/test/` only: add `backend/src/test/` if tests need helpers.
  - **For Backend 3:** when a request breaks a rule, the message is Zod's own, such as "body/title Too big: ...". The contract says a message can be shown to the learner, so give the rules friendlier words.
- **Done:** Backend 2. The server signs people in with Google and remembers them for 30 days after the last use. `/docs` lists the finished endpoints, with a button to sign in.
  - **Decided:** sessions in the database, no JWT. Tables and server code say `user`, the docs keep "learner". Names come from Google at the first sign-in only, for a later "change your name" in Settings (product.md, "Later"). `updated_at` comes with that feature.
  - **For Backend 3:** a route for learners takes the `requireUser` hook. The check of answers against `openapi.yaml` is a function in `account.test.ts`: move it out on its second use, and let the role hook give `backend/src/test/` to the test writer. One test there counts all rows of `users` and `sessions`, and must change once another test file signs people in.
  - **For Backend 8:** the session cookie is `Secure`. Safari does not keep it on `http://`, so an iPhone on the Wi-Fi address cannot sign in to the real server without HTTPS.
- **Done:** Backend 3, first half. `GET /api/lessons` gives one page at a time (`page`, `pageSize`, `total`), and Lessons (S1) uses it. Review (S6) still asks for every lesson. Checked by the tests only, not opened in a browser: the look did not change.
  - **Decided:** pages by number (offset), not by cursor, because S1 has page buttons. Kim wanted them in the contract before the server is written.
  - **Decided, for the second half:** 5 tables: `lessons`, `topics`, `lesson_topics`, `vocab_entries`, `questions`. `created_at` and `updated_at` on lessons and words, `created_at` only on questions.
  - **Decided, for the second half:** a lesson is never made twice. The app sends a `requestId` with a new lesson, unique for each owner in `lessons`, and the same id always gives the same lesson, also while the first request is still at work. So the app can send it again by itself when the connection was lost.
- **Next:** Backend 3, second half: the server. Kim has approved it.

## 1/1/2027

- **Done:** Screens 7. The owner deletes a lesson from "More" on S3 or from the end of "Lesson info", after a card asks first. Checked in Chrome at 1280 and 390 px, light and dark, against the mock-up; not in Safari or on an iPhone.
  - **Changed for every page:** under the pointer, a red button gets a deeper ground and its words keep their colour. A card in the middle of the page scrolls in a window too low for it.
  - **Learned:** pages show the last answer they have while they load a new one. After a delete, `refresh.lessonDeleted` therefore removes the old lists instead of marking them as old.
- **Done:** Screens 8. Add lesson, the lesson page and Settings say what stops the learner (the 10 times a day, the monthly budget, an own AI key that is refused) and lead to Settings. What was typed on Add lesson is still there after that visit. Checked in Chrome at 1280 and 390 px, light and dark, against the mock-up; not in Safari or on an iPhone.
  - **Changed for every page:** the notes with "Add my key" have smaller words. On a phone, "Try again" in the line about words not in the quiz has its own row.
  - **For Backend 5 and AI 7:** a key has the new field `works`. A call the AI company refuses sets it to false, and the next call that works sets it to true.
  - **Good to know:** in the browser's mock the budget and the key never run out: only the tests turn that on (`budgetUsedUp`, `aiKeyStopped`).
- **Decided:** putting the app online is now the piece "Deploy", the last one of the backend stage. It was Backend 2 before. The old Backend 3 to 9 are now Backend 2 to 8, here in the log too.
- **Decided:** Kim tried the app and found small things to fix in the interface. They wait until the backend stage is finished; ask Kim for the list then.
- **Next:** Backend 1, a server and a database that start with one command. It was explained to Kim on 1/1/2027; wait for a yes.

## 31/12/2026

- **Done:** Screens 2. A lesson quiz asks about every word in about 30 questions, Mixed asks for more typing on words going well, and "Learned words" counts words right on 2 different days, at least once by typing. The mock now follows the whole contract. Checked by the tests only, not opened in a browser: the look did not change, only the text of the (i) card on the dashboard.
  - **Decided:** in a review in Mixed, 2 in 3 of the words going well get a typed question, counted exactly. Only which words they are changes from run to run.
  - **For Backend 5 and 6:** the picking (`features/quiz/picking/`) and `learnedWords` in `lib/progress.ts` are plain functions with tests, so the server can follow the same cases.
- **Done:** Screens 3, the Settings page (S8): an own AI key, the theme and the account. The theme is chosen only there now, and on a phone "Add lesson" is a button on top of S1. Checked in Chrome at 1280 and 390 px, light and dark; not in Safari or on an iPhone.
  - **For Screens 4:** the own key and the free lessons left are in `useAiUsage` (`api/queries.ts`). Making a lesson has to refresh it, which nothing does yet. On S2 on a phone no item of the bar is marked.
  - **For Screens 8:** the "Works" tag shows for every saved key. The API does not say when a saved key has stopped working.
  - **Learned:** Kim approved mock-ups of several new screens on 27/12 (Settings, the free lessons on S2, sharing, a friend's link). They are in the folder of the old project, `.impeccable/mocks/phase0/`, not in this one.
  - **Learned:** all 4 README pictures show the sidebar or the phone bar, so a change to either means taking them again.
- **Done:** Screens 4. Add lesson says how many free lessons are left and stops "Create lesson" when none is; a text, list, page or PDF that is too long, and a PDF over 10 MB, each get a note. Checked in Chrome at 1280 and 390 px, light and dark, against the mock-ups; not in Safari or on an iPhone.
  - **Decided:** Kim agreed the words for a PDF over 10 MB, and the fixed-width font for the AI key. Both are in screens.md.
  - **For Screens 8:** the blue note is `KeyNote` in `features/lesson-form/`. While the monthly budget is used up, S2 still counts free lessons and shows a red note after "Create lesson".
- **Done:** Screens 5. The owner shares a lesson by link and turns sharing off (S3); S1 shows and filters own and shared lessons; a lesson made from a link always leads to its exact page. Cards over the page share one look. Checked in Chrome at 1280 and 390 px, light and dark, against the mock-ups; not in Safari or on an iPhone.
  - **Decided:** Kim agreed the words for sharing or copying that fails. They are in screens.md.
  - **For Screens 6:** a copied link leads to `/shared/<token>` (`PAGE_PATHS.sharedLesson`), which has no page yet. The browser's mock signs in only Kim, who owns every lesson, so a friend's view was checked with a changed copy of the mock data.
  - **For Screens 7:** the S3 buttons are in `LessonButtons.tsx`. The red edge of the broken-page card is already gone.
  - **Learned:** in Playwright, `context.route` stops the mock's service worker from loading. Block other sites with Chrome's `--host-resolver-rules` instead.
- **Done:** Screens 6. A friend who opens a shared link is told why to sign in, lands on the lesson and has it under "Shared with me". A link or lesson that no longer works shows a card, on S3 and S4 too. On a phone the whole sign-in page is ruled paper. Checked in Chrome at 1280 and 390 px, light and dark, against the mock-ups; not in Safari or on an iPhone.
  - **Changed for every page:** a request the server refuses (400 to 499) is no longer sent 3 more times, so its message shows at once instead of after about 7 seconds.
  - **Good to know:** in the browser a copied link always says "This link no longer works", because loading the page starts the mock again. The tests open working links.
  - **For Screens 7:** a deleted lesson's link and page already show the card to friends. Kim agreed the look of the delete button on 28/12: the mock-up is in `.impeccable/mocks/delete-too-long/`, not in git.
  - **Noticed:** "Try again" on S7 is 34 px tall, under the 44 px for touch screens.
- **Decided:** S2 keeps what was typed when "Add my key" leaves the page. Not built yet: a small job of its own, with a line in screens.md.
- **Next:** Screens 7, deleting a lesson. Explain it to Kim and wait for a yes.

## 30/12/2026

- **Done:** the second half of Clean-up 7, editing a lesson. All 1026 pictures of the old and the new app are the same. 110 of them are new: more of edit mode's hover, focus and error states.
  - The lesson info fields, which S2 and S3 share, are in `components/` and their rules in `lib/lessonInfo.ts`. No feature imports from another any more, and lint checks it.
  - **Learned:** the note under Clean-up 3 about the 6px corners of `:focus-visible` no longer holds. They are in Tailwind's base layer now, so any class wins over them; only the ring itself (`outline` and `box-shadow`) is outside the layers.
- **Done:** axios and constants. Requests go through `api/http.ts`, and fixed values are in `src/constants/`. Checked in the browser: signing in, Cancel while the notes are made, a lesson from a link and from a PDF, deleting a word.
  - **Learned:** axios uses XHR in a browser unless told otherwise, which goes around the mock's Cancel (`mocks/cancel.ts` wraps `fetch`), so `adapter: "fetch"` has to stay while the mock is in use. By default it also hands back the plain text of an answer that is not JSON; `http.ts` turns that into an error.
  - **For Backend 1:** a POST without a body (sign in, sign out, making a quiz) now says `Content-Type: application/x-www-form-urlencoded`, which axios adds.
- **Done:** the clean code rules, in "Code" and "Comments" of [general.md](standards/general.md) and "Components" of [frontend.md](standards/frontend.md). Both reviews now report untidy code that a change adds. What was there before is noticed in the plan of a piece ("Tidy up").
  - The app does not follow them yet: about 1050 of its 8400 lines are comments. The Read-through deals with that.
  - **For the Read-through:** the "Could not load" block is repeated on 5 pages, and `mocks/handlers.ts` is one function for every endpoint.
- **Done:** CSS in one place. All hand-written CSS but the quiz's and the review's is in `src/styles/`, mostly as Tailwind utilities. The old and the new app were compared element by element (S1 to S7, light and dark, laptop and iPhone size): no visible difference.
  - **Changed on purpose:** in Firefox the audio bar shows a ring when it has the focus, as in other browsers. It was not tried in Firefox itself.
  - **For Clean-up 8:** `paper-block` is a plain class only the quiz and the review use, so it goes with them. Like all plain CSS it wins over Tailwind classes on the same element: take it off before giving a card its own padding. Until then `main.tsx` has to import the styles after the router, or the padding on S4 and S6 changes.
- **Done:** the reading part of the Read-through. No bug was found. What to fix is cut into Read-through 1 to 4 in the roadmap.
- **Decided:** a lesson that cannot be loaded gets the dashboard's error card. Quiz and Review follow in Clean-up 8.
- **Done:** Read-through 1. What was written twice has one home, and a lesson that cannot be loaded shows a card with "Try again". Checked in the browser: S3 reading and editing and the new card, on a laptop and at 390 px, the 390 px ones in dark too; S2 on a laptop.
  - **For Clean-up 8:** `LoadError` is ready for Quiz and Review, and `counted` for "1 question" on S6.
- **Done:** the (i) card on the dashboard stays open on a press on its own text. The Topic and Series lists on S1 had the same fault: a press on the edge of the open list closed it. Checked in Chrome with a mouse, the (i) card with touch too; not in Safari or on an iPhone.
  - **Learned:** `main` can take the focus (for "Skip to content"), so a press on plain text anywhere moves the focus there, and coming back from another tab reports it again. Code that listens for the focus leaving has to allow for it, as `components/useOutside.ts` does. A test for it needs the app's real routes, because test routes without that `main` pass either way.
- **Done:** Read-through 2. Long files with several jobs are split, and `lib/lesson.ts` is gone. The old and the new app were compared element by element (S1 to S3, S5 to S7, light, laptop and iPhone size): the same. The quiz (S4) shuffles its questions, so it cannot be compared this way; only imports changed there.
  - **For Clean-up 8:** the page widths (`data-wide`, `data-medium-wide`, `data-flush-top`), which older entries place in `routes.tsx`, are in `Layout.tsx` now. `components/BoldText.tsx` and the function `parseBold` are used only by the quiz, so they can move there; the type `TextPart` is shared with S3.
- **Decided:** Read-through 3, splitting the mock API, is dropped as a piece of its own. Screens 1 has to change the mock for the new contract anyway, so it splits it then.
- **Done:** Read-through 4. The comments that are not needed are gone from the frontend except Quiz and Review, and from the scripts, the hooks and the settings: about 460 comment lines are left of 1230. A script compared every changed file with the old one without its comments: no code changed.
  - **Decided:** a few words on what a value stands for, such as its unit, may stay ([general.md](standards/general.md), "Comments").
  - **For Screens 1 and Clean-up 9:** `types.ts`, `mocks/handlers.ts` and `scripts/check-mocks.mjs` are long and lost their headings. Screens 1 splits the mock and the types; Clean-up 9 looks at the script.
- **Done:** the first half of Clean-up 8, the quiz run (S4, and S6 while a review runs). `quiz.css` is gone and the large components are split. The old and the new app were compared element by element in 35 states (light and dark, 1280 and 390 px, with hover, focus, answers and the end screen): the same, but for the focus ring below.
  - **Changed on purpose:** what cannot be loaded on S4 and S6 gets the error card with "Try again". The question squares, "Show mistakes" while pressed, "Show answers" while open, and an option under the pointer show the focus ring, which their own line used to hide. With motion turned off on the device, the quiz jumps to the next question instead of gliding.
  - **For the second half:** `review.css`, `ReviewPage.tsx` and the class `paper-block`, which only they still use. `.review-lesson .level-tag` in `review.css` becomes a `className`, and then the class name `level-tag` can go; `button` and `link-button` are gone already.
  - **Learned:** with `Math.random` fixed before the app starts, the quiz can be compared this way too.
- **Done:** the second half of Clean-up 8, the choices on S6. `review.css`, `paper-block` and `level-tag` are gone, `ReviewPage.tsx` is split, and its rules are in `reviewRules.ts`. The old and the new app were compared element by element in 17 states (light and dark, 1280 and 390 px, with hover, focus, ticked lessons and a new learner): the same.
  - **Learned:** the disk of this Mac ignores capitals, so `ReviewChoices.tsx` and `reviewChoices.ts` cannot stand side by side: an import finds the wrong one here and the right one on GitHub.
  - **For Clean-up 9:** in dark, the white tick in the tick boxes on S6 is hard to see on the light blue, about 2.2 to 1. The topic boxes use the darker `--on-blue` there. Changing it is a change in the look, so Kim sees it first.
- **Done:** the first half of Clean-up 9. Tailwind's reset (Preflight) is on, the classes that only undid the browser's styling are gone, and lint fails on an unknown class name. The old and the new app were compared element by element in 1278 states (S1 to S7, light and dark, 1280 and 390 px, with hover, focus, errors and open cards), in Chrome: no visible difference. Not checked in Safari or on an iPhone.
  - **Learned:** Preflight takes away the flash an iPhone shows on a tap; `base.css` gives it back.
  - The old CSS files were already gone after Clean-up 8.
- **Done:** the second half of Clean-up 9, and with it the frontend clean-up. Lint stops files over 200 lines, functions over 150 and complexity over 15; what was over is split. `lesson-detail` and `quiz` have subfolders by subject. Checked in Chrome on a laptop: S6 in light and dark, a review, a quiz continued and restarted, S3 reading and editing a word. Not opened at 390 px, because no styling changed but the tick.
  - **Changed on purpose:** in dark, the tick in the lesson boxes on S6 is dark, as in the topic boxes. Kim approved it.
  - **For Screens 1:** `types.ts` and `mocks/handlers.ts` are left out of the limits in `.oxlintrc.json`. Take those exceptions out once they are split.
  - **Limit:** the lint rule that keeps features apart knows subfolders one level deep. A folder inside one needs a pattern of its own.
- **Done:** the first half of Screens 1. The mock's handlers and the types are split by subject, and the lint exceptions for them are gone. Nothing changed for a learner.
- **Decided:** Kim approved Screens 1 in two pull requests. The mock gets every endpoint of the contract now; the screens that use them come in Screens 3 to 8. "Learned words" and picking harder questions stay in Screens 2.
- **Done:** the second half of Screens 1. The mock, the requests and the types follow the new contract. A learner notices four things: any Google account can sign in, everyone has "Add lesson", each person sees only their own and shared lessons, and a 3rd lesson on one day is refused with a plain line. Sharing, deleting, the own key and the limits work in the mock but have no screens yet. Checked in Chrome on a laptop: signing in, two lessons from a link, and the refusal of the third. Not opened at 390 px.
  - **Decided from the glossary:** work paid by an own key does not count towards the daily limits, also after the key is removed.
  - **For Screens 3 and 6:** a request that fails is tried 3 more times, also when trying again cannot help ("no longer shared", "not found"), so those messages show only after some seconds. That is not new.
  - **For Screens 4:** the mock checks the limits after the wait for the notes, so a refusal shows after the waiting screen. A link or PDF with `too-long` in its name is too long.
  - **For Screens 5 and 7:** `QuizPage.tsx` shows the error page when the lesson is asked for again and refused, also in the middle of a run. Once a lesson can be unshared or deleted, that would break S3-AC30.
  - **For Screens 5:** the link to a lesson's original page (S3-AC31) was in no piece; the roadmap has it there now.
  - **Learned:** a test that looks at the focus right after `findBy` can fail now and then: React may put the element on the page a moment before the effect that moves the focus runs. Wait for the focus with `waitFor`.
- **Next:** Screens 2. Explain it to Kim and wait for a yes.

## 29/12/2026

- **Done:** the agent team, defined again. Five roles with one job each: the leader (the main conversation, in every session), `plan-reviewer`, `test-writer`, `coder` and the new `code-reviewer`, which looks at every change before the push. The review on GitHub stays, and both use [one list](standards/review.md). A hook stops an agent that changes a file or runs a git command that belongs to another role.
  - Comments on pull requests have a short, fixed shape now, because Kim found them long and hard to follow.
  - **Tried and dropped:** starting the whole session as an agent (the `agent` setting). It replaces Claude Code's own instructions, among them how to write memory. The leader's instructions are loaded by a hook at the start of a session instead.
  - **Limit:** the hook reads file edits and ordinary git commands. It misses a shell command such as `sed -i` that changes a file, and the forms of git listed at the top of `roles.mjs`, so the leader still looks at `git diff` and `git log`.
- **Decided:** the screenshot tests from Clean-up 1 are removed. Kim does not mind a few pixels and will report what looks wrong in daily use. They can be found again in the history, in pull request 7.
- **Done:** Clean-up 2, Tailwind with Notebee's values and the stricter lint rules. The old and the new app were compared element by element (S1 to S7, light and dark, 1280 and 390 px): only the flying bee on S7 differed.
  - **Learned:** the Prettier plugin for Tailwind removes the space in `${on ? " x" : ""}` and so joins two class names. `tailwindPreserveWhitespace` stops it; no test catches it.
  - **For Clean-up 3:** the rules on `main` (`index.css`) and the 6px corners of `:focus-visible` (`theme.css`) are outside Tailwind's layers, so they win over its classes. A button moved to Tailwind would change its corners when it has the focus.
- **Done:** Clean-up 3, the sidebar, the buttons and the cards over the page. Pictures of the old and the new app (316, S1 to S7, light and dark, laptop and iPhone size) were the same but for the corners of a few buttons, the focus ring and the theme card.
  - **Changed on purpose:** buttons with a thin outline ("Cancel", "Keep editing") show the focus ring, which their outline used to hide. On a phone the bottom bar is dimmed too while the theme card is open, as the old code meant but did not do.
  - **Learned:** the screenshot scenes in pull request 7 still work. Run from a temporary folder against a copy of `main` and a copy of the branch, they compare a clean-up piece in about 4 minutes, with nothing added to the project. The picture of the slim quiz bar can differ by 2 px between two runs of the same app.
- **Done:** Clean-up 4, sign in and the dashboard, each cut into parts. Of 360 pictures of the old and the new app, 344 were the same and the other 16 differed by 1 to 47 pixels.
  - **Changed on purpose:** the Google button keeps its focus ring while the mouse is on it.
  - **For Clean-up 5 to 8:** a page that needs more width than the others puts `data-wide` on its outer element (76rem, `routes.tsx`). The button size `medium` is there for buttons inside a block.
- **Done:** Clean-up 5, the Lessons screen. All its pictures, 236 of them with hover and focus, are the same in the old and the new app.
  - **Fixed on the way:** the red-pen circle on the dashboard has its round line ends back, which Clean-up 4 had lost. Tailwind does not see a class name that touches `${`; [frontend/CLAUDE.md](../frontend/CLAUDE.md) warns about it now.
  - **For Clean-up 6 to 8:** a page whose head stays at the very top puts `data-flush-top` on its outer element (`routes.tsx`).
- **Done:** Clean-up 6, the Add lesson screen. All 428 pictures of it and of S3 edit mode, with hover and focus, are the same in the old and the new app, and so are the 322 of the other screens.
  - **Changed on purpose:** "Add topic" shows the focus ring, which its outline used to hide.
  - **For Clean-up 7:** S3 edit mode already uses the shared form boxes (`components/TextFields.tsx`); the rest of its styling is still in `lesson-detail.css`.
  - **For Clean-up 8:** `data-medium-wide` on a page's outer element gives it 64rem (`routes.tsx`), the width the quiz needs too.
- **Done:** the first half of Clean-up 7, reading a lesson. All 502 pictures of S3, reading and editing, with hover, focus and scrolling, are the same in the old and the new app, and so are those of the other screens.
  - **For the second half:** `lesson-detail.css` holds only edit mode's rules now. `Notice` and `VocabGroupHead` are shared by both modes. The lesson info fields still come from `lesson-form/`: move them to `components/` and take the exception out of `.oxlintrc.json`.
  - **For Clean-up 8:** `LevelTag` takes a `className`, so S6 can size it without `.level-tag`.

## 28/12/2026

- **Done:** Docs 5, the standards. Oxlint stays, because ESLint's TypeScript plugin does not support TypeScript 7 yet. Docs 6, the README and the instructions for AI agents.
- **Done:** the full set of docs is approved. Setup 0: the two sample lessons with BBC texts are replaced by our own ("A garden for all ages" and "Faces in everyday things"), and every commit was rewritten without them, so commit ids from before today no longer match.
- **Decided:** a lesson made from a link always links to the exact page it came from, in a `link` field of its own.
- **Done:** Setup 1, the code is public at [KimKhanhDo/notebee](https://github.com/KimKhanhDo/notebee). Setup 2, the automatic checks on every pull request.
- **Done:** Setup 3, Claude reviews every pull request ([review.yml](../.github/workflows/review.yml)). It runs on Kim's Claude subscription, so when the subscription's limit is reached the review fails and has to be run again later.
- **Done:** Setup 4, the agent team ([build-piece](../.claude/skills/build-piece/SKILL.md)). It was tried on a check for broken links between the docs: the plan was ready at the first review, and the code passed its 14 tests without changing them.
- **Decided:** Claude merges by itself once the checks and the review pass.
- **Done:** one job, one session. A session starts by saying what it will do ([pick-up](../.claude/skills/pick-up/SKILL.md)) and ends by opening the next one ([hand-over](../.claude/skills/hand-over/SKILL.md)). A hook reminds Claude to hand over when the context is half full.
- **Done:** Clean-up 1, screenshot tests. `npm run screenshots` takes 316 pictures of the app before and after a branch, on the same machine, and compares them exactly: about 5 minutes the first time, 2 and a quarter after that. GitHub runs it on every pull request. A 1 px change to a padding and one step of a colour each made it fail. The picture files are compared as well, because Playwright leaves out the smoothed pixels at the edges: without that, a corner half a pixel rounder passed in about 20 pictures.
  - **Tried and dropped:** stored pictures drawn in Docker. They came to 45 MB, and Kim does not want pictures in git. Chromium needs `--disable-partial-raster`, or 4 pixels of one picture change now and then.
  - **Seen in the pictures, not fixed:** on an iPhone "Creating quiz..." takes two lines inside its button. The buttons on four error screens have no styling: S3 and S6 could not load, S4 could not start or open a run. The fill of the quiz progress bar still moves for people who turned off motion: the rule in `theme.css` does not reach inside a `<progress>`.
- **Next:** the agent team (a leader in every job, code review also before the push), then Clean-up 2.

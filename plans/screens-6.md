# Screens 6: open a friend's link

**Goal:** a friend who opens `/shared/<token>` signs in, lands on the lesson, and has it in "Shared with me" from then on. A link or lesson that no longer works shows a clear card.

**From the docs:** [screens.md](../docs/screens.md) S7 (S7-3, "Layout", S7-AC6), S3 "Sharing" (from "A friend who opens the link"), S3-AC19, S3-AC22, S3-AC24; [api-contract.md](../docs/api-contract.md), the part on sharing; `POST /api/shared-lessons` in [openapi.yaml](../docs/openapi.yaml). Mock-ups Kim approved on 27/12 are in `~/Desktop/english-app/.impeccable/mocks/phase0/`: `img/link-off-*`, `img/signin-link-desk-*` and `img/signin-link-phone-*` (not the `-b-` ones), with `mock.css` and `pages/`. Where they differ from screens.md, screens.md wins: the card's words are there, and the card has no border.

**Changes** (in `frontend/src/`)

- `features/shared-lesson/SharedLessonPage.tsx`, new, at `PAGE_PATHS.sharedLesson(":token")` inside the layout, so S7 opens first for someone signed out. It opens the link and goes to the lesson with `replace`, so Back does not return to `/shared/...`. Loading: `Loading`. Failed: `LessonLoadError`, with "Try again" when it is not the link's fault.
- `api/queries.ts`: `openedLinkQuery(token)`. A query fits although it is a POST: opening twice changes nothing, and it runs once under StrictMode. No `refresh` entry: `/shared/...` is only reached by loading the app or from signing in, and both start with an empty cache.
- `api/queries.ts`: an answer in the 400s is not asked for again (`shouldRetry(failures: number, error: unknown): boolean`, in the order TanStack passes them). Today every error but "not signed in" is retried 3 times, so a dead link would show "Loading" for about 7 seconds. Server errors and a lost connection are still retried 3 times.
- `components/LessonLoadError.tsx`: `NO_LONGER_SHARED` shows the new card "This link no longer works". S3 and S4 use this component already, so an old lesson page and "Continue" get the card too.
- `features/quiz/QuizPage.tsx`: the card also shows when the lesson is in the cache but no run could start, or an unfinished one could not be opened (`?run=`), because sharing was turned off. An open run stays (S3-AC30).
- `components/PageCard.tsx`, new: the centred card that `PageError` and the new card share. New icon `unlink` in `Icon.tsx`, with the path from the mock-up.
- `features/sign-in/`: `isShareLink(next)` in `next.ts`; `SignInPage` shows the line "Sign in to see the lesson your friend shared with you." above the button, with the link icon, when it is true.
- `features/sign-in/`: on a phone the whole page is ruled paper and the sign-in part sits right of the red line, as screens.md says and the mock-up shows. Today the paper stops under the picture.

**Tidy up:** nothing. The "Try again" button on S7 (`SignInNote.tsx`) is written by hand and 34 px tall; changing it changes the look, so it stays for now and goes in the log.

**Done when**

1. Signed out, `/shared/<token>` shows S7 with the extra line; after signing in the friend is on that lesson (S7-AC6). The line is not there from any other page.
2. Signed in, the link opens the lesson, S1 lists it under "Shared with me", and Back does not come back to the link.
3. The owner's own link opens their lesson.
4. A dead or unknown link shows the card with its words and "Go to dashboard", and no "Try again" (S3-AC22). So do S3 and S4 for a lesson no longer shared, S4 also when the lesson was already loaded.
5. A new link after an old one brings the lesson back with the friend's scores (S3-AC24).
6. When the server fails, the page says why, and "Try again" opens the lesson.
7. A refused request is sent once; a server error is still tried again.
8. Looked at in a browser: S7 from a link and from the home page, and the card, at 1280 and 390 px, light and dark, against the mock-ups. The broken-page card looks as before.

**Tests:** screen tests for 1 to 4 and 6, in `features/shared-lesson/SharedLessonPage.test.tsx` beside the page, with the S3 and S4 cases in the tests of those pages. One test in `api/queries.test.ts` for 7. Nothing new for 5: `mocks/handlers/sharing.test.ts` covers what the mock keeps, and the page adds nothing to it. 8 is looked at, not tested. No existing test becomes unnecessary.

**Not in this piece:** the "Privacy policy" link on S7 (Use 1); keeping what was typed on S2 when "Add my key" leaves the page (its own small job); deleting a lesson (Screens 7); a second person in the browser's mock.

**Docs in the same pull request:** `docs/screens.md`, "Type", names Be Vietnam Pro for the English a learner reads on S3 (agreed by Kim); the roadmap and the log.

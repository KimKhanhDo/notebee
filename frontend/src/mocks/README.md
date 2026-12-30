# Mock API

A stand-in for the backend, made with MSW. It answers the frontend's requests in the browser and in tests, with made-up lessons kept in memory: reloading the page starts again.

It still follows the contract from before the new plan: an invite list, no sharing, no limits. The differences are listed in [api-contract.md](../../../docs/api-contract.md), "Changing the contract", and go away in Screens 1 of the [roadmap](../../../plans/roadmap.md).

## What is where

- `src/mocks/handlers/`: MSW handlers for every endpoint of the prototype, one file for each subject, over the in-memory `db.ts`. `createHandlers(db, base)` in `index.ts` puts them together and gives tests a fresh db. The first handler that answers wins, so signing in and out come first, then the guard that refuses people not signed in, then the rest. `answers.ts` holds the error answers. `POST /api/lessons/{id}/quiz` draws with the question selection function.
- `src/mocks/review.ts`: the words of each review choice for the signed-in learner, and drawing a review run with the question selection function. A review run is stored with its question ids, so its answers can be checked.
- `src/mocks/dashboard.ts`: the S5 numbers for the signed-in learner, with days by the time zone the request names.
- In the browser, `moveDatesToToday` in `db.ts` moves every fixture date by whole days so the latest answer falls today, and S5 shows this week's answers. Tests keep the fixed dates.
- Who is signed in: `db.signedInId`, one of `KIM` (lesson owner of every fixture lesson), `FRIEND` (invited, owns nothing) and `STRANGER` (not invited, refused everywhere) from `db.ts`, or absent when nobody is signed in (401 on every endpoint but signing in). The browser starts signed out; the mock "Sign in with Google" (`POST /api/auth/sign-in`) signs in the account in `createHandlers(db, base, { googleAccount })`, Kim by default. Screen tests pass `renderRoutes(routes, { as: FRIEND })`, `as: null` for nobody, and `googleAccount` for who signs in.
- `src/mocks/notes.ts`: stand-in for AI call 1 ("Create lesson" on S2): the reading lesson's notes and lesson info for any link (topics suggested only from existing ones), simple notes from a pasted transcript, the reading lesson's notes for any PDF, placeholder meanings for a word list. `createHandlers(db, base, { notesDelayMs, linkFails })` sets how long it takes (2 s in the browser, 0 in tests) and makes every link unreadable, for tests.
- `src/mocks/createLesson.ts`: builds a new lesson from a checked request (`handlers/lessonRequest.ts` does the checking). `src/mocks/startRun.ts`: stores a new quiz run, for a lesson or a review.
- `src/mocks/makeQuestions.ts`: stand-in for AI call 2, building each word's questions with `src/mocks/generate.ts`. Creating a lesson starts it straight after the notes; "Create quiz", "Done" and "Try again" call it again. `createHandlers(db, base, { quizDelayMs, quizFails })` sets how long it takes (1.2 s by default) and makes it fail, for tests.
- `src/mocks/data/*.json`: one file per lesson, each `{ lesson, questions, sessions, attempts }`. Three cases: dialogue (READY, with a finished run), reading (FAILED: its first quiz could not be made), no transcript (READY, with an unfinished run, so S5 shows "Continue"). `fixtures.ts` imports them (a cast is needed because JSON widens literal types).
- `src/mocks/raw/*.txt`: the source text of each lesson, written for this project; the mock checker verifies transcript segments and source vocabulary against them.
- `src/mocks/cancel.ts`: in the browser, MSW hands handlers a copy of the request whose signal never aborts. `trackCancels` (called in `main.tsx`) numbers each fetch that has a signal (with axios that is every request) and notes the aborted ones; a handler asks `wasCancelled(request)` instead of reading `request.signal`, so "Cancel" on the S2 waiting screen makes no lesson in the browser too.
- In the browser, a link with `unreadable` in it (e.g. `https://example.com/unreadable`) shows S2's "Could not read this page" case.
- Media URLs in the mocks are placeholders (`REPLACE_WITH_REAL_ID`, `example.com`) that the player cannot play.

After any edit to `src/mocks/data` or `src/mocks/raw`, `npm run check-mocks` must print "No errors". It implements the automatic checks in docs/ai-content.md, "Automatic checks", and is the prototype for the backend's checks.

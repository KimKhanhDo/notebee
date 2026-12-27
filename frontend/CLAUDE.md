# Frontend

React app for the screens in [docs/screens.md](../docs/screens.md), running on the MSW mock API until the backend arrives in P4. Use the words in [docs/glossary.md](../docs/glossary.md) for names in code and tests. Project-wide rules (language, spelling, docs, git) are in the root [CLAUDE.md](../CLAUDE.md).

Stack: React and TypeScript on Vite, React Router, TanStack Query; YouTube media plays in an `<iframe>`, audio (mp3) links in a plain `<audio>` element. Versions are newer than most training data: React 19, React Router 8, TanStack Query 5, MSW 3, TypeScript 7, Vite 8, Vitest 5. Check the type definitions in `node_modules` before assuming an API (e.g. MSW 3 uses `onUnhandledFrame`, and its Vite plugin `msw/vite` serves the worker, so no worker file is committed).

## Where code goes

Code is organised by **feature**: each screen's folder holds its page, the parts only it uses, and their tests.

| Folder | Holds |
|---|---|
| `src/features/lessons/` | S1 Lessons: rows, status pill, search, filters, pages |
| `src/features/lesson-form/` | S2 `AddLessonPage`, and the lesson info fields it shares with S3 edit mode |
| `src/features/lesson-detail/` | S3 Lesson detail: read mode, edit mode, word editor |
| `src/features/quiz/` | S4 Quiz and S6 Review (a review runs like a quiz, in the same `QuizRunView`), plus the kinds of questions (`modes.ts`), the 💡 hint and letter boxes (`hint.ts`), answer checking (`check.ts`) and the question selection function (`select.ts`, ported by the backend in P4) |
| `src/lib/` | Pure helpers used by two or more features (`lesson.ts`, `format.ts`), and the learner's progress per word (`progress.ts`: the mistake list, ported by the backend in P4) |
| `src/components/` | React components used by two or more features |
| `src/api/` | `client.ts` (typed API client), `queries.ts` (TanStack Query) |
| `src/types.ts` | The data contract; the backend must match it |
| `src/mocks/`, `src/test/` | Mock API and test helpers (see below) |

A file starts in the feature that uses it. When a second feature needs it, move it to `lib/` (plain TypeScript) or `components/` (React), so a feature imports only from its own folder, `lesson-form/`, and the shared folders.

Pure logic (filtering, selection, validation, what the frontend works out instead of storing) lives in its own `.ts` file with its own tests; components call it and render.

## Styles for touch screens

A `:hover` rule goes inside `@media (hover: hover)`, or a phone keeps it after a tap. Text in a field is at least 16px under `@media (pointer: coarse)`, or iPhone Safari zooms in when it is tapped.

## Data from the API

- Screens reach the API only through `api` in `client.ts`, so the transport can change in one file.
- Every query key, query and cache refresh lives in `api/queries.ts`. Read with its hooks and query options (`useTopics()`, `useQuery({ ...lessonQuery(id), refetchInterval })`); after a change, call the matching `refresh.*`. A new endpoint or a new kind of change gets its key, query or `refresh` entry there first.

## Tests

Tests sit beside the file they test: `filters.ts` and `filters.test.ts`. A test that uploads a file builds it with `File` from `node:buffer`: under jsdom the request goes through Node's fetch, which cannot send jsdom's `File`. Screen tests start with `// @vitest-environment jsdom` (the default environment is node), render through `renderRoutes` from `src/test/render.tsx` (memory router, fresh query client, fresh mock db), and check what the learner sees: roles, labels and text, never class names or styles. The question selection function is written tests first.

## Mock API

- `src/mocks/handlers.ts`: MSW handlers for every endpoint in docs/api-contract.md, section 3, over the in-memory `db.ts`. `createHandlers(db, base)` gives tests a fresh db. `POST /api/lessons/{id}/quiz` draws with the question selection function.
- `src/mocks/review.ts`: the words of each review choice for the signed-in learner, and drawing a review run with the question selection function. A review run is stored with its question ids, so its answers can be checked.
- `src/mocks/dashboard.ts`: the S5 numbers for the signed-in learner, with days by the time zone the request names.
- In the browser, `moveDatesToToday` in `db.ts` moves every fixture date by whole days so the latest answer falls today, and S5 shows this week's answers. Tests keep the fixed dates.
- Who is signed in: `db.signedInId`, one of `KIM` (lesson owner of every fixture lesson), `FRIEND` (invited, owns nothing) and `STRANGER` (not invited, refused everywhere) from `db.ts`, or absent when nobody is signed in (401 on every endpoint but signing in). The browser starts signed out; the mock "Sign in with Google" (`POST /api/auth/sign-in`) signs in the account in `createHandlers(db, base, { googleAccount })`, Kim by default. Screen tests pass `renderRoutes(routes, { as: FRIEND })`, `as: null` for nobody, and `googleAccount` for who signs in.
- `src/mocks/notes.ts`: stand-in for AI call 1 ("Create lesson" on S2): the reading lesson's notes and lesson info for any link (topics suggested only from existing ones), simple notes from a pasted transcript, the reading lesson's notes for any PDF, placeholder meanings for a word list. `createHandlers(db, base, { notesDelayMs, linkFails })` sets how long it takes (2 s in the browser, 0 in tests) and makes every link unreadable, for tests.
- `makeQuestions` in `handlers.ts`: stand-in for AI call 2, building each word's questions with `src/mocks/generate.ts`. Creating a lesson starts it straight after the notes; "Create quiz", "Done" and "Try again" call it again. `createHandlers(db, base, { quizDelayMs, quizFails })` sets how long it takes (1.2 s by default) and makes it fail, for tests.
- `src/mocks/data/*.json`: one file per lesson, each `{ lesson, questions, sessions, attempts }`. Three cases: dialogue (READY, with a finished run), reading (FAILED: its first quiz could not be made), no transcript (READY, with an unfinished run, so S5 shows "Continue"). `fixtures.ts` imports them (a cast is needed because JSON widens literal types).
- `src/mocks/raw/*.txt`: source text extracted from the BBC PDFs; the mock checker verifies transcript segments and source vocabulary against them.
- `src/mocks/cancel.ts`: in the browser, MSW hands handlers a copy of the request whose signal never aborts. `trackCancels` (called in `main.tsx`) numbers each fetch that has a signal and notes the aborted ones; a handler asks `wasCancelled(request)` instead of reading `request.signal`, so "Cancel" on the S2 waiting screen makes no lesson in the browser too.
- In the browser, a link with `unreadable` in it (e.g. `https://example.com/unreadable`) shows S2's "Could not read this page" case.
- Media URLs in the mocks are placeholders (`REPLACE_WITH_REAL_ID`, `example.com`) that the player cannot play.

After any edit to `src/mocks/data` or `src/mocks/raw`, `npm run check-mocks` must print "No errors". It implements the automatic checks in docs/ai-content.md, "Automatic checks", and is the prototype for the backend's checks in P5.

## Commands

Run from `frontend/`:

```sh
npm run dev           # http://localhost:5173 with the MSW mock API
npm test              # Vitest
npm run build         # tsc + production build (mocks are excluded)
npm run check-mocks   # must print "No errors"
npm run lint          # Oxlint, must print nothing
npm run format        # Prettier writes every file; format:check only checks
```

Lint is Oxlint (`.oxlintrc.json`, ESLint's rule names), because ESLint's TypeScript plugin does not support TypeScript 7 yet. Formatting is Prettier (`.prettierrc.json`, 120 columns); Markdown and mock data are not formatted (`.prettierignore`). Before a pull request, `npm run lint`, `npm run format:check`, `npm test` and `npm run build` must pass.

The PostToolUse hook in `.claude/hooks/after-edit.mjs` runs on every Edit and Write: it rejects em dashes, formats the file with Prettier and lints it with Oxlint, runs `tsc` after `.ts/.tsx/.json` edits here, and runs the mock checker after mock data edits. Since it reformats the file, read it again before an edit whose old text it may have changed. During a multi-file change its `tsc` errors can come from files not yet updated; run `npx tsc` once the change is complete.

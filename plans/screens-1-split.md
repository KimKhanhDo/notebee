# Screens 1, part 1: split the mock and the types

Screens 1 is two pull requests. This one only moves code. The second makes the mock and the types follow the new contract.

**Goal:** the mock API and the types are small files by subject, so part 2 can change one subject at a time. Nothing changes for a learner.

**From the docs:** [general.md](../docs/standards/general.md), "Code"; [frontend.md](../docs/standards/frontend.md), "Where code goes" and "Components" (lint limits). The [roadmap](roadmap.md), Screens 1.

## Changes

`src/types.ts` becomes the folder `src/types/`:

- `account.ts` (`SignedInPerson`), `errors.ts` (`ApiError`), `lesson.ts` (lessons, words, their requests), `quiz.ts` (questions, runs, answers), `review.ts`, `dashboard.ts`.
- `index.ts` passes them all on, so the files that import `types` stay as they are.

`src/mocks/handlers.ts` becomes the folder `src/mocks/handlers/`:

- `index.ts`: `createHandlers(db, base, options)` puts the lists below together, and `handlers` for the browser. Both keep their names and arguments.
- `context.ts`: `HandlerOptions`, and the `MockContext` each list gets: `db`, `base`, `options`, `me()`, `owns(lesson)`.
- `answers.ts`: `error`, `notFound`, `badRequest`, `notOwner`, `INVITE_ONLY`.
- One function per subject that returns its handlers: `account.ts` (sign in, sign out, me, and the guard for people not signed in), `lessons.ts`, `vocab.ts`, `quiz.ts` (making questions, runs, answers), `review.ts`, `dashboard.ts`, `topics.ts` (topics and series).
- Beside the folder, in `src/mocks/`:
  - `createLesson.ts`: builds the stored lesson (`lessonFromRequest`, `suggestTopics`).
  - `makeQuestions.ts`: `makeQuestions`.
  - `startRun.ts`: `startRun` builds and stores a quiz run, for a lesson (with `lessonId`) and for a review (without).
- `handlers/lessonRequest.ts`: reads and checks the request for a new lesson. It gives back the body, or the error answer.
- `has` (does a text hold the search words) goes to `src/mocks/has.ts`, for the lesson list and for topics and series.

The answers to a new lesson keep their order: 403, the delay, cancelled, "Lesson data is missing", "PDF file is missing", the link or title, the number of topics.

MSW uses the first handler that answers. Signing in and out come before the guard, and the guard before all others: `index.ts` keeps that order.

## Tidy up

- The exceptions for `src/types.ts` and `src/mocks/handlers.ts` in `.oxlintrc.json` go. No new exception takes their place.
- The checks of a new lesson's request move out of the handler, which is over the limit for branches.
- Written twice now, once afterwards: storing a run (`startRun`), "mode must be...", "At most ... topics" and "Title is required" (in `answers.ts`).
- The signed-in person's answer is also written twice. It stays until part 2, which changes its fields.

## Done when

- `npm run lint` passes without the two exceptions.
- `npm test` passes with no test file changed.
- `npm run format:check`, `npm run build` and `npm run check-mocks` pass.
- The answers of the mock are the same: status, message and body, and the order of the checks. Few tests look at a message, so the code reviewer compares each handler with the old file.

## Docs (the leader)

`src/mocks/README.md` ("What is where"), `frontend/CLAUDE.md`, `docs/api-contract.md` section 7, `docs/glossary.md`, and the folder table in `docs/standards/frontend.md` (new row for `types/`).

## Tests

No new ones: no behaviour changes, and `mocks/handlers.test.ts` and the screen tests cover every endpoint.

## Not in this piece

Anything from the new contract. Splitting `handlers.test.ts`: tests have no limit on length.

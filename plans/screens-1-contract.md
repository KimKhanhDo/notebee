# Screens 1, second half: the new contract

**Goal:** the types, the requests and the mock API follow [openapi.yaml](../docs/openapi.yaml), so Screens 2 to 8 only have to build screens. What a learner notices: anyone can sign in, everyone has "Add lesson", they see only their own lessons and the ones shared with them, and a 3rd lesson on one day is refused with a plain message.

**From the docs:** [api-contract.md](../docs/api-contract.md), sections 3 to 5, and section 7 for the differences; screens.md S7-AC2, S7-AC4, S5-AC9, S5-AC11, S2-AC17 to AC20, S3-AC17 to AC30 (what the server does, not the screens).

## Changes

**Types** (`src/types/`): `SignedInPerson` is `id, name, firstName, email`. `Lesson` gets `link`, `shareToken`, `sharedBy`; `LessonSummary` gets `sharingOn`, `sharedBy`. New: `Whose`, `ErrorCode` (and `code` in the error body), `ai.ts` (`AiUsage`, `SavedAiKey`, `SaveAiKeyRequest`), `sharing.ts` (`ShareLink`, `OpenShareLinkRequest`, `OpenedLesson`), `SignInRequest`.

**Requests** (`src/api/`):
- `http.ts`: `put`; `post` can take search params; `ApiError` has `code?: ErrorCode`, absent when the answer has no known code. The list of codes is `constants/errorCodes.ts`, and the type comes from it.
- `client.ts`: `signIn(code)`, `aiUsage`, `saveAiKey`, `removeAiKey`, `deleteLesson`, `shareLesson`, `stopSharing`, `openShareLink`; `whose` for lessons, topics and series; `topics` gives names and has no `q`, like `series`; `timeZone` on `createLesson`, `generateQuiz` and `aiUsage`, by default the device's.
- `googleCode.ts`: a fixed code, standing in for Google's sign-in window.
- `queries.ts`: signed out means `NOT_SIGNED_IN` only. A 401 with `GOOGLE_SIGN_IN_FAILED` must not end the session. Topics and series on S2 and S3 ask with `whose=MINE`, S1 without; `refresh` still renews both.

**App:** `canAddLessons` and the page that refuses S2 are gone. S7 loses the refusal note, and "Invite only." becomes "New here? Signing in with Google makes your account." The greeting uses `firstName`, no longer the first word of `name`. S2 and the lesson page decide by `code` (`PAGE_NOT_READABLE`, `NOT_FOUND`), not by status. Any other refusal shows its `message` where errors show today.

**Mock** (`src/mocks/`), by subject:
- `access.ts`: whether a person owns, can open, has lost or never had a lesson. A friend's opened token is stored (`openedWith`), and they have access while it equals the lesson's `shareToken`. So turning sharing off needs no clean-up, and a new link has to be opened again. A lesson without a `shareToken` is open to no friend. `POST /api/shared-lessons` answers 410 `NO_LONGER_SHARED` to anyone with a token that is not in use now, never 404; the owner's own link adds nothing. Lost gives `NO_LONGER_SHARED` (410), never had gives `NOT_FOUND` (404), a friend who tries to change gives `NOT_OWNER` (403). Every endpoint uses it, words included.
- A deleted lesson stays in the db, marked deleted, with its words, questions and answers: 404 for its owner, 410 for friends who opened it, 404 for others.
- A lesson from a link stores that `link`; no other lesson has one. PATCH changes only the fields of `UpdateLessonRequest`, so never `link`, `ownerId` or `shareToken`. `source` is still filled in with the link.
- Topics and series are names in alphabetical order, each once, ignoring capitals (the first one found gives the spelling).
- Lists, topics, series, "Continue", the mistake list and the review choices use only lessons the learner can see. Streak, chart, studied lessons and learned words use all of them.
- Changing or deleting a lesson or its words while it is `GENERATING_QUIZ` gives `QUIZ_BEING_MADE`. Sharing works then.
- Going on with a run needs access to the lesson. Saving an answer needs only the learner's own run and one of that run's questions, in lesson runs too.
- `limits.ts`: 2 lessons and 10 remakes a day, by the `timeZone` in the request. Recorded when the lesson or the questions are saved, so failed and cancelled ones do not count, and deleted lessons do. "Create quiz" on a `FAILED` lesson counts as nothing, and neither the daily limit nor the budget stops it. When no word needs questions, nothing is made or counted. The budget is checked before the daily limit.
- Work paid by an own key is not recorded: a free lesson is one "on the app's own AI account" (glossary).
- Sizes: 50,000 characters of pasted text, 50 words, both only without an own key; a PDF of 10 MB (10 * 1024 * 1024 bytes) for everyone. Checked before the notes are made. A link or PDF name with "too-long" in it gives `TEXT_TOO_LONG` without an own key, so Screens 4 can be tried. The numbers go in `constants/limits.ts`.
- Own key: a key that starts with `sk-ant-` works, any other is refused. Only its masked form is kept. With a key no daily limit, budget or text limit applies.
- `HandlerOptions` gets `budgetUsedUp` and `aiKeyStopped`, for tests. A PDF with "unreadable" in its name gives `PDF_NOT_READABLE`, as a link does today.
- People: Kim, Friend and `NEWCOMER` (replaces `STRANGER`), who has a Google account but no Notebee account until the first sign-in. An account Google does not know gives `GOOGLE_SIGN_IN_FAILED`. Emails end in `@example.com`.
- `error(code, message)` finds the status from the code, so the two always match. A cancelled "Create lesson" has no code in the contract: it answers a plain `Response` with 499 outside `error()`, which nobody reads.
- A request that breaks the contract (missing or too long fields, wrong level or time zone, more than 5 topics) gives `INVALID_REQUEST`.
- Fixture lessons are private. Tests share them with a helper (below).

**Tidy up:** `Number`-only status checks in the app go (above). `toLesson` must not send `ownerId`, `openedWith` or the deleted mark. New mock files stay under the lint limits; `handlers/quiz.ts` (104 lines) is split if it grows two jobs.

**Docs** (the leader): `mocks/README.md`, `frontend/CLAUDE.md`, `docs/standards/frontend.md`, api-contract.md section 7 (only "Learned words" and "Picking questions in Mixed" stay behind), roadmap, log. The coder fixes the comments in `constants/http.ts` and `api/queries.ts`.

## Names both sides use

- `StoredLesson`: `openedWith: Record<string, string>` (person id to the token they opened), `deleted?: boolean`, `shareToken?: string`.
- `MockDb`: `people: SignedInPerson[]`; `aiKeys: Record<string, SavedAiKey>` by person id; `aiUse: { userId: string; kind: "LESSON" | "REMAKE"; at: string }[]`. `createDb(files)` starts them, with Kim and Friend as the people.
- `mocks/db.ts` exports `KIM`, `FRIEND`, `NEWCOMER` (`user_newcomer`). Kim: `Do Kim`, `Kim`, `kim@example.com`. Friend: `Tran Minh`, `Minh`, `minh@example.com`. Newcomer: `Le An`, `An`, `an@example.com`. The sidebar goes on showing `name`.
- `src/test/share.ts` (test writer): `shareWith(db: MockDb, personId: string, ...lessonIds: string[]): void`.
- `api`: `signIn(code: string)`, `listLessons({ q, whose, level, topic, series })`, `createLesson(body, pdf?, signal?, timeZone?)`, `generateQuiz(lessonId, timeZone?)`, `aiUsage(timeZone?)`, `saveAiKey(key: string)`, `removeAiKey()`, `deleteLesson(id)`, `shareLesson(id)`, `stopSharing(id)`, `openShareLink(shareToken: string)`, `topics(whose?)`, `series(whose?)`.
- `api/googleCode.ts` exports `GOOGLE_CODE`.
- `HTTP_STATUS`: `GONE` 410, `CONTENT_TOO_LARGE` 413, `TOO_MANY_REQUESTS` 429.
- `greeting(now, firstName?)` shows the name it is given.
- `NO_FREE_LESSONS_LEFT` says "You have used today's 2 free lessons. Come back tomorrow to add more.", which S2 shows after "Could not create the lesson."
- A masked key is `sk-ant-...` and the last 4 characters.

## Done when

1. Every request in openapi.yaml has a handler and a client function, and each error code has the status in api-contract.md section 5.
2. A second learner cannot see, change or find a private lesson, and never gets the owner's results, email or share token.
3. Sharing on, open, off, on again, and deleting behave as in S3-AC17 to AC30.
4. The limits count as in the table in api-contract.md, "Free lessons and own AI keys".
5. A new Google account lands on S5 as a new learner, with "Add lesson" in the sidebar.
6. A 3rd lesson shows the message on S2 and keeps the form.
7. Lint, format, tests, build, `check-mocks` and `check-doc-links` pass.

## Tests

New, in `mocks/handlers/`: `sharing.test.ts` (access, sharing, deleting, what stays and what goes, open runs), `limits.test.ts` (day by time zone, what counts, own key, sizes). Screens: S7 (new account, Google refuses and the message stays), S2 (3rd lesson; a 422 that is not `PAGE_NOT_READABLE` is not shown as an unreadable page), the greeting with a family name first. One test that an unknown code or a page without JSON leaves `code` empty.

Also: `link` survives a PATCH that sends one.

Existing tests change where the rule changed: invite list, the greeting taken from a full name, `canAddLessons`, topic objects from `/api/topics`, a friend who saw every lesson without a share link, more than 2 lessons in one test. Tests of the invite list go.

## Not in this piece

The screens for sharing, deleting, limits, the own key, "Whose lessons" and "This link no longer works" (Screens 3 to 8). The link to the original page on S3 (S3-AC31). "Learned words" and picking questions (Screens 2). The privacy policy link on S7 (Use 1).

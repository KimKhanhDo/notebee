# Backend 3, first pull request: pages in the lesson list

Kim approved this on 2/1/2027: the contract gets pages now, before the server is written. The server itself is the second pull request.

## Goal

S1 asks the API for one page of 8 lessons instead of the whole list. A learner sees no difference.

## From the docs

- `docs/openapi.yaml`, `GET /api/lessons` and `LessonList` (already changed on this branch).
- `docs/screens.md`, S1-AC13 (pages), S1-AC15 (the current rows stay until the new list arrives), S1-AC16 (nothing matches), S6-AC7 ("Pick lessons" lists every `READY` lesson).

## Changes, all in `frontend/src/`

- `types/lesson.ts`: `LessonList { lessons, total }`.
- The page is a second argument everywhere, optional, so `LessonFilters` and `hasFilters` stay as they are:
  - `api/client.ts`: `interface PageRequest { page?: number; pageSize?: number }` and `listLessons(filters: LessonFilters = {}, pages: PageRequest = {}): Promise<LessonList>`. A 0 is sent too, not dropped.
  - `api/queries.ts`: `queryKeys.lessonList(filters, pages = {})` gives `["lessons", filters, pages]`, and `lessonListQuery(filters, pages = {})`.
- `mocks/handlers/lessons.ts`: reads `page` and `pageSize`; both or neither, whole numbers from 1, otherwise `400 INVALID_REQUEST`. `total` counts after the search and filters. Past the last page: an empty `lessons` with the real `total`.
- `features/lessons/useLessonList.ts`: takes the page too. It loads that page, and the next one in advance when there is one, so "Next" shows at once. It still checks again while a lesson on the page is `GENERATING_QUIZ`.
- `features/lessons/LessonSheet.tsx`, `LessonsPage.tsx`: show the rows they are given instead of cutting them out of the whole list. `pages.ts` keeps its functions and its tests: `pageOf(total, requested)` still gives the numbers and the last page.
- `features/quiz/review/ReviewChoices.tsx`: still asks for every lesson, and reads `lessons`.

Three cases to get right:

- **While a new page loads**, the old rows stay with their own numbers, "1-8 of 47 lessons" and circled page. All of these change together when the new page arrives.
- **A page past the last one** (an old link with `?page=9`, or lessons deleted meanwhile): the address changes to the last page, replacing the entry in the history, and that page shows. Until it arrives, the rows that were on screen stay; on a first visit, "Loading..." stays. "No lessons yet" or "No lessons match" never appears on the way: those are for `total` 0 only.
- **No lessons at all** (`total` 0): the address is left alone. Without a search or filter only "No lessons yet" may show, also with `?page=2`. Whether nothing matched follows from the search and filters of the list on screen (`shownFor`), not from whether that list is old: the comment about "only one query key" in `useLessonList.ts` is no longer true.

## Tidy up

Nothing found beyond what the change touches.

## Done when

1. `GET /api/lessons?page=2&pageSize=8` on the mock gives lessons 9 to 16, newest first, and the `total` of the search and filters. Without both, it gives every lesson.
2. One of the two without the other, 0, or a word is refused with `INVALID_REQUEST`.
3. S1 shows pages, numbers and totals as before, also with a search or filter.
4. `/lessons?page=9` with 3 pages shows page 3, and the address says so.
5. The rows, their numbers and the circled page stay as they were until the next page arrives.
6. S6 lists lessons beyond the first 8.
7. Every check in `docs/standards/frontend.md`, "Before a pull request", passes.

## Tests

- New, mock: lines 1 and 2, in one or two tests.
- New or changed, S1: line 4 (the address is new), and line 5 with a page that is held back. The existing page tests cover line 3, but "shows 8 lessons a page, numbered on from page to page" reads each page straight after the press: it has to wait for it now.
- New, S1: a learner with no lessons at `/lessons?page=2` reads "No lessons yet".
- New, S6: line 6, unless an existing test has more than 8 lessons.
- Existing tests that read `api.listLessons()` as an array, or put an array in the cache, change to the new shape. None becomes unnecessary, except what tests a function that goes.

## Not in this piece

The server, a choice of page size for the learner, pages in S6, and any change of look.

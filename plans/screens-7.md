# Screens 7: delete a lesson

**Goal:** the owner of a lesson can delete it, from the lesson page or from edit mode, after a card asks first. Kim approved the piece on 1/1/2027 and the mock-up on 28/12.

**From the docs:** [screens.md](../docs/screens.md) S3: story S3-8, "What the owner sees" (the "More" menu), "Lesson status", "Deleting a lesson", S3-AC14, S3-AC25 to AC28 and AC30; "Look and feel". [api-contract.md](../docs/api-contract.md), "Deleting a lesson". The mock API and `api.deleteLesson` already do their part and are tested (`mocks/handlers/sharing.test.ts`); only the screen is missing.

**Look:** the mock-up in `.impeccable/mocks/delete-too-long/`: `mock.css` (the rules under "Round 2" win) and the markup in `build.py`.

## Changes

All paths are in `frontend/src/`.

- `features/lesson-detail/deleting/useDeleteLesson.ts`: the mutation. When it works: go to `PAGE_PATHS.lessons` with `replace`, so that Back does not lead to a lesson that is gone, then `refresh.lessonDeleted`.
- `api/queries.ts`, `refresh.lessonDeleted(qc, lessonId)`: the cached lesson, lesson lists, dashboard and review word counts are removed, not only marked as old, so that no page shows the deleted lesson while it loads or when loading fails. Topics and series are only refreshed: edit mode is using them. The lesson page must not ask for the deleted lesson again or flash "This lesson does not exist." on the way out.
- `features/lesson-detail/deleting/DeleteLessonAsk.tsx`: the card, an `OverlayCard` with `role="alertdialog"`, `place="centred"` and the bin in a red circle. The 380 px of `centred` is fine, the mock-up's 420 is not needed.
  - Title "Delete this lesson?". Text: "**[title]** and its notes, words and quiz will be gone for good. You cannot undo this.", with "Friends you shared it with will lose it too." between the two sentences while `lesson.shareToken` is set. Second paragraph: "Your streak and learned words stay."
  - "Keep lesson" (first, so it gets the focus) and a red "Delete lesson", which reads "Deleting..." while it works. Both are disabled then, and Escape or a press outside does nothing: it is too late to keep the lesson.
  - A failure of any kind shows "Could not delete the lesson. Try again." with `role="alert"`, and the card stays open. The focus goes back to "Delete lesson", which lost it by being disabled. A new try takes the message away.
- `components/OverlayCard.tsx`: `text` takes a `ReactNode`, for the bold title and the two paragraphs: its `<p>` becomes a `<div>`, still linked by `aria-describedby`. A `centred` card wraps a long title and scrolls in a window too low for it, as `wide` does. The other cards look the same.
- `features/lesson-detail/reading/MoreMenu.tsx`: the button with three dots, named "More" (`aria-expanded`), and under it one item, "Delete lesson" with the bin, disabled while `generating`, as "Edit" is. A press outside closes the menu (`useOutside`); Escape closes it and gives the focus back to "More". Pressing the item closes the menu and opens the card. "Keep lesson" gives the focus back to "More".
- `features/lesson-detail/reading/LessonButtons.tsx`: `MoreMenu` after "Share", for the owner only. On a phone Edit, Share and More share one row, More 44 px wide.
- `features/lesson-detail/editing/EditView.tsx`: "Delete lesson" under the fields of the "Lesson info" tab, above it a thin line. Disabled while the lesson or a word is being saved. "Keep lesson" keeps everything typed and gives the focus back to the button.
- `docs/screens.md`, "Look and feel" (done by the leader): the red bin, and Delete in the list of cards over the page.
- `components/Icon.tsx`: a filled `more` icon (three dots).
- `components/Button.tsx` and `styles/theme.css`: under the pointer, a `danger` button gets a deeper ground and its words keep their colour (`--red-pen-hover`: 88% red pen with black, in dark mode with white). "Delete lesson" in edit mode turns red as a whole under the pointer; the "Delete" of each word stays as it is.

**Tidy up:** `brightness-92` on the red button, which darkened its words too. Nothing else found in these files.

## Done when

- The owner finds "Delete lesson" in both places; a friend sees neither, and no "More".
- Keeping the lesson, by the button, Escape or a press outside, sends nothing and changes nothing.
- Deleting leads to the lesson list without that lesson, and the deleted lesson never shows there, not even while the list loads. The mistake list's size, "Continue" and the review word counts no longer include it; the streak, chart, studied lessons and learned words stay as they were.
- The card tells about friends only while sharing is on.
- A failure keeps the card open, and a second try works.
- "Delete lesson" in the menu waits while questions are being made.
- It matches the mock-up at 1280 and 390 px, light and dark.

## Tests

In a new `features/lesson-detail/DeleteLesson.test.tsx`, on the mock API:

1. Coming from a loaded lesson list, from "More": the card opens on "Keep lesson" with its text; deleting shows "Deleting...", then the list. While the new list request is held back, the title is not on screen; afterwards the list is there without it. No request for the deleted lesson follows (S3-AC25, S3-AC26). Catches: wrong page, old list, a request for a lesson that is gone.
2. From the end of "Lesson info": opens the same card; Escape keeps the lesson and what was typed (S3-AC25).
3. The line about friends shows only on a shared lesson.
4. A failed delete keeps the card open with its message; the focus is on "Delete lesson"; the second try works.
5. While the first questions are being made, "Delete lesson" in "More" is disabled (S3-AC28).
6. In `api/queries.test.ts`, as for `sharingChanged`: `lessonDeleted` leaves no cached lesson, list, dashboard or review word counts, and marks topics and series as old.

The existing test that a friend sees only "Start quiz" (S3-AC14) gets "More" added if it does not cover it already. What the server does (S3-AC26 to AC28, AC30) is tested in `mocks/`. No test becomes unnecessary.

## Not in this piece

Deleting from the lesson list; undo; the messages of Screens 8; keeping what was typed on S2.

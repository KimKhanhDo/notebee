# Screens 5: sharing a lesson

**Goal:** an owner shares a lesson by link and stops sharing it (S3). Everyone can tell own lessons from shared ones (S1), and open the page a lesson was made from (S3). Cards over the page share one look.

**From the docs:** [screens.md](../docs/screens.md): "Cards that open over the page", S1 (S1-AC8, 11, 13, 17), S3 "Layout" and "Sharing" (S3-AC11, 14, 17, 18, 19, 29, 30, 31), "Look and feel". [api-contract.md](../docs/api-contract.md) "Sharing". Mock-ups Kim approved: `~/Desktop/english-app/.impeccable/mocks/phase0/` (`img/share-*`, `s3-*`, `s1-whose*`; measures in `mock.css`, where the last rules win). Where a mock and screens.md differ, screens.md wins.

## Changes

**S3, sharing**
- `features/lesson-detail/sharing/ShareCard.tsx`: "Share this lesson" (`role="dialog"`), texts from screens.md. A checkbox with `role="switch"` named "Share by link", described by "On: anyone with the link" or "Off" (the mock's words). The switch moves at once and ignores presses while saving, but keeps the focus. The link part opens only when the token is there; when turning off, it closes once the server has answered, "Copy link" cannot be used while saving, and the old link stays in the field until the part has faded. The two parts grow and fade as in the mock; the hidden one cannot be reached by keyboard or screen reader. "Done" at the end.
- `sharing/CopyLink.tsx`: a read-only field named "Share link" and "Copy link". After copying, the button itself turns green with a tick and its name becomes "Copied" for 2 seconds. A separate, visually hidden `role="status"` says "Link copied". If the browser refuses: select the link and show "Could not copy the link. Copy it from the box."
- `sharing/useSharing.ts`: the two requests. A failure shows in the card as `role="alert"`: "Could not turn sharing on: <the server's message>" or "Could not turn sharing off: <the server's message>", and the switch goes back. The copy message above is an alert too.
- `PAGE_PATHS.sharedLesson(token)` = `/shared/<token>`. The link is `window.location.origin` plus that path.
- `refresh.sharingChanged(qc, lessonId, shareToken | undefined)` in `api/queries.ts`: cancels a running request for the lesson (while a quiz is being made S3 asks every 2 seconds, and an older answer would undo the change), writes the token into the cached lesson and refreshes the lesson lists.
- `LessonCard.tsx`: "Share" (icon `link`) after "Edit", owner only, on every status, `GENERATING_QUIZ` included. Closing gives it the focus back. On a phone "Start quiz" has its own row first, then "Edit" and "Share". The buttons move to their own file, `LessonButtons.tsx`.

**S3, info line**
- `sourceDisplay(source?: string, link?: string)` gives `undefined` when both are missing. With a link, `href` is always the link, and the text is the source when that is a name, else the link's host without "www.". Without a link, as today.
- `LessonInfo.tsx`: "Shared by <name>" with the link icon, last in the line, on its own line on a phone.

**S1**
- `filters.ts`: `whose` (`MINE`, `SHARED_WITH_ME`) in the address, read ignoring capitals, unknown values dropped, counted by `countChosen`. Order in the address: `q`, `whose`, `level`, `topic`, `series`.
- `LessonFilterColumn.tsx`: the group "Lessons" (All, Mine, Shared with me) above Level. Topic and series list only the names of the chosen lessons (`useTopics(whose)`, `useSeries(whose)`). "Clear filters" moves the focus to the first option of the column, now "All".
- The column gets taller. In a window 800 px high everything in it must fit: less space between rows and groups in low windows. In a window too low even for that, the column keeps the height of the window and scrolls on its own, so it never covers "Add lesson"; an open list is reached by scrolling the column. Above that height the column does not cut off the open lists. `FilterDropdown.tsx`: a list opens upwards when there is no room for it below in the window and there is more above.
- `LessonRow.tsx`: link icon after the title of an own shared lesson, with "shared by link" for screen readers. It is outside the `h2`, so the row keeps the title as its name; "Shared by <name>" with the icon under the title on a laptop. On a phone: title, description, then one line with the date, "Shared by" and the status. The date and "Shared by" are in the page once; only CSS moves them on a phone. The row's description for screen readers, in order: date, "Shared by Lan" or "shared by link", status, description.

**Cards over the page**
- `OverlayCard.tsx`: a third place `wide` (480 px, text on the left) for Share. All three darken by 30% and blur 2.5px. "Sign out?" still leaves the bottom bar clear and usable. The first focus goes to the first button or field.
- `--shadow-card` in `theme.css`: light `0 2px 6px rgb(31 42 68 / 0.08), 0 16px 40px -12px rgb(31 42 68 / 0.42)`; dark `inset 0 0 0 1px var(--rule), 0 16px 40px -12px rgb(0 0 0 / 0.7)`. The dashboard's (i) card uses it too. `PageError.tsx` uses it in place of its red edge.

**S4**
- `QuizPage.tsx`: a failed refetch of the lesson no longer replaces a run that is open. The error page shows only when there is no lesson to show.

## Tidy up

`LessonCard.tsx` is split as above. Nothing else found in these files.

## Done when

- Each criterion above holds, and lint, format, tests and build pass.
- In Chrome at 1280 x 800 and 390 px, light and dark: the Share card off, on, copied and failed; S3 as owner and friend; S1 with an own shared lesson, a friend's lesson and the open filters; Discard, Sign out, the (i) card and the broken-page card. A friend's view needs a temporary change to the mock data, never committed, because the browser's mock only signs in Kim, who owns every lesson.
- At 1280 x 800 an open Topic or Series list of 6 or more options is wholly inside the window.

## Tests

| Where | Catches |
|---|---|
| `LessonDetailPage.test.tsx` | Share off by default; on shows a link with the token and refreshes S1; off removes it; on again gives another link (S3-AC17 to 19). Copy writes the full link and says "Copied", then goes back; a refused copy. A failed request puts the switch back and says so. Works while the quiz is being made (S3-AC29). A friend has no "Share" and sees "Shared by Kim" (extend the existing S3-AC14 test). Escape closes and gives the focus back |
| `sourceDisplay.test.ts` | Name with link, address with link, link only, and today's two cases (S3-AC31) |
| `filters.test.ts` | `whose` read from and written to the address, unknown value dropped, counted |
| `LessonsPage.test.tsx` | "Mine" and "Shared with me" (S1-AC17); topics follow the choice; "Shared by" and "shared by link", private rows have neither (S1-AC11) |
| `QuizPage.test.tsx` | Sharing turned off during a run: the lesson is asked for again and refused, and the run can still be answered to the end (S3-AC30) |

The test that "Clear filters" focuses "All levels" changes to "All". No test becomes unnecessary. Looks are checked in the browser only.

## Not in this piece

Opening a friend's link and the "This link no longer works" card (Screens 6). "More" and "Delete lesson" (Screens 7). Until Screens 6 a copied link leads to a page that does not exist yet.

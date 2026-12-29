# Clean-up 7, second half: editing a lesson

**Goal:** S3 in edit mode is styled with Tailwind and cut into parts with one job each, and no feature imports from another. Learners see the same app, give or take a few pixels.

**From the docs:** [frontend.md](../docs/standards/frontend.md), "Where code goes", "Components", "Styling" and "For everyone, on every device"; [frontend/CLAUDE.md](../frontend/CLAUDE.md), "Prototype and standards"; [screens.md](../docs/screens.md), S3. Where screens.md describes something the app does not do yet, the app stays as it is today.

## Changes, in `frontend/`

1. **The lesson info fields leave `src/features/lesson-form/`**, because S2 and S3 both use them. Contents stay the same; only paths change.
   - `info.ts` becomes `src/lib/lessonInfo.ts`, and `info.test.ts` becomes `src/lib/lessonInfo.test.ts`.
   - `LessonInfoFields.tsx`, `Field.tsx`, `LevelField.tsx` and `TopicPicker.tsx` move to `src/components/`.
   - Imports follow, also in `src/mocks/handlers.ts` and `create.test.ts`. The "Until Clean-up 7" exception goes from `.oxlintrc.json`.
2. **`src/features/lesson-detail/`**, cut up. Texts, `id`s, element order, `aria-` attributes and focus moves stay.
   - `LessonDetailPage.tsx` keeps loading, the error page, `generate` and whether the lesson is being edited. `EditView.tsx` (new) holds the draft, the tabs, "Done", "Cancel" and the discard question. It is mounted when editing starts, so its state starts fresh each time.
   - `VocabEditor.tsx` keeps what is open and the saving. `WordTable.tsx` (new) draws one group's table, `WordRow.tsx` (new) one word with its buttons, and `DeleteWordAsk.tsx` (new) the question in the row. `wordChanges` moves to `words.ts`.
   - `AddLine.tsx` (new): the dashed "Add word" and "Add grammar point" button.
3. **`lesson-detail.css` goes.** All of it can be classes. If a rule cannot be written well as one, keep it in a small CSS file with a comment saying why.
4. **`frontend/CLAUDE.md`** (the leader): the line about the import between features goes, and only Clean-up 8 is left to move styling.

Watch out:

- **Rules that lose today must not start to win.** Check the old rules' order and weight: `git show origin/main:frontend/src/features/lesson-detail/lesson-detail.css`, and `theme.css`, which comes later in the build. Known cases:
  - `.paper-block` beats `.edit-tabs__panel`: the panel has all four corners round and 24px of padding, on a phone too. Replace it by classes, as `LessonCard.tsx` does.
  - `.vocab-table td` beats `.vocab-actions { text-align: right }`: Edit and Delete start at the left of their cell. The delete question is a flex box and does sit at the right.
  - On a phone the cell with the word form has no padding (4px above and below on a wide screen), and the last row keeps its line, because there the line belongs to the row.
  - `.lesson-detail .notes-fields > * + *` beats the zero padding and border of the Grammar fieldset.
- The focus ring's `outline` and `box-shadow` in `theme.css` are outside Tailwind's layers; its 6px corners are in the base layer and lose to any class. So "Add word" keeps its 12px corners in focus, and a tab its 14px corners at the top.
- Preflight is off: `h1`, `p`, `fieldset`, `legend`, tables and plain buttons need their margins, padding, borders and font set. The floated legends and the `clear` after them stay.
- Two Tailwind classes for one property on one element have no safe order: use one, or `!`.
- The distance above "Add word" is 40px after a group and 16px without one; above "Add grammar point" it is always 12px.
- `max-width: 39.99rem` is `max-sm:`. A `:hover` rule applies only with a mouse. On a phone the words "Edit" and "Delete" and the table's head are hidden from sight only.
- Leaving with "Done" still starts the new questions only for a `READY` lesson with changed words, and with the lesson the server sent back; "Cancel" uses the lesson as it is. "Edit" clears an earlier error of `generate`.

## Done when

- `npm run lint`, `npm run format:check`, `npm test` and `npm run build` pass. No test changed except for import paths.
- No file in `src/features/` except a test imports from another feature. The `lesson-detail` exception in `.oxlintrc.json` is gone; the one for test files stays.
- No class name in `lesson-detail/` is without a rule, and no rule is without a user.
- No component file in the folder is above about 200 lines.
- The leader compares pictures of the old and the new app, light and dark, at 1280, 900, 700 and 390 px: the three tabs, errors, word form, adding, deleting, the discard question, a lesson with no quiz, words not in the quiz, hover and focus; S3 reading and S2 too. They differ by a few pixels at most.

## Tests

None new: no behaviour changes. `test-writer` moves `info.test.ts` and corrects the import paths in it and in `create.test.ts`; nothing else in them changes. `LessonDetailEdit.test.tsx`, `LessonDetailPage.test.tsx` and `AddLessonPage.test.tsx` pass unchanged.

## Not in this piece

The unstyled error page of S3, S4 and S6 (Clean-up 8), and any change to the look, the texts or how the screen works.

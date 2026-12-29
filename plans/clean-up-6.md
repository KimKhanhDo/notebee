# Clean-up 6: the Add lesson screen

**Goal:** S2 Add lesson is styled with Tailwind and cut into parts with one job each. Learners see the same app, give or take a few pixels.

**From the docs:** [frontend.md](../docs/standards/frontend.md), "Where code goes", "Components", "Styling" and "For everyone, on every device"; [frontend/CLAUDE.md](../frontend/CLAUDE.md), "Prototype and standards"; [screens.md](../docs/screens.md), S2 and S3 "Editing". Where screens.md describes something the app does not do yet (such as the free lessons left), the app stays as it is today.

## Changes, in `frontend/src/`

1. **`components/TextFields.tsx`** (new), the boxes that S2 and S3 edit mode both use today through `.paper-form`: `TextInput`, `TextArea` (with `lined` for the ruled paper), `SelectBox` and `FieldError` (a `span`, or a `p` with `role="alert"`). They pass every other prop and `ref` on. The ruled lines stay hand-written, in a small CSS file beside it, with the reason.
2. **`features/lesson-form/`**
   - `AddLessonPage.tsx` keeps the state, the request and the layout. New: `LinkField.tsx`, `WaitingCard.tsx`.
   - `LessonInfoFields.tsx` keeps the group of optional fields. New: `Field.tsx` (`Field`, `RequiredStar`, `TitleField`), `LevelField.tsx`, `TopicPicker.tsx` (with the "New topic" state).
   - `TranscriptInput.tsx` goes. New: `OtherWayCards.tsx`, `WayPanel.tsx`, `PdfDrop.tsx`, and `ways.tsx` for what they share (`WAYS`, `tabId`, `panelId`).
   - The order of the elements, the texts, `id`s, focus moves and every `aria-` attribute stay as they are.
3. **`lesson-form.css`** keeps only what Tailwind cannot do well, each with a comment: the hand-drawn highlighter stroke on the waiting card, light and dark. The keyframes of the waiting card go to `theme.css` as `--animate-*`, as for S7, and are used through the `animate-*` classes: Tailwind leaves out one that no class uses. The highlighter's full width for less motion stays in `lesson-form.css`, because the `background` there wins over classes.
4. **S3 edit mode**, only what it needs to live without `.paper-form`: `WordForm.tsx` and `NotesFields.tsx` use the new boxes, `LessonDetailPage.tsx` drops the class, and the label rule for `.word-form label`, `.grammar-fields__point label` and `.notes-field` moves to `lesson-detail.css`. The rest of S3 is Clean-up 7.
5. **`index.css`**: `.field-hint` and `.field-error` go, once nothing uses them.
6. **Page width**: `body:has(.add-lesson) main` goes. S2's outer `section` gets `data-medium-wide`, for which `MAIN` in `routes.tsx` gets `has-data-medium-wide:max-w-[64rem]`. Update the comment above `MAIN`. The "Only a lesson owner can add lessons." page keeps the normal width.
7. **`.oxlintrc.json`**: S3's labels wrap their box, and lint accepts only controls it knows. If it complains, name the new boxes in `settings` (`jsx-a11y`, `components`: `TextInput` is an `input`, `TextArea` a `textarea`, `SelectBox` a `select`), so S3 keeps its markup.
8. **Buttons**: `.way-panel__head .button` and `.pdf-file .button` become `className`.

Watch out:

- Preflight is off: headings, paragraphs, `fieldset`, `legend` and plain buttons need their margins, padding, borders and font set. Where the old CSS left the browser's own margin (the "Only a PDF can be used here." line), it stays.
- **Rules that lose today must not start to win.** `.way-panel textarea { min-height: 14rem }` is weaker than `.paper-form :is(...)`, so the boxes are as tall as their `rows`. `.paper-block` (`theme.css`) and `.add-lesson-wait` are equally strong, and `theme.css` comes later, so the waiting card has 24px of padding today, also on a phone, not `44px 32px 40px`. When in doubt, read the old rules with `git show origin/main:<file>` and look at the order of the files in a build of them.
- A field that is invalid and has the focus has a blue line, not a red one.
- A nudged way card (`way-card--nudge`) gets the paler blue of the hover under a mouse; a chosen one keeps its blue.
- `:focus-visible` in `theme.css` sets `box-shadow` outside Tailwind's layers. The boxes have no ring, only a blue line, so they need `shadow-none!`. The level options and the PDF area show the ring on a neighbour of the focused input.
- Two Tailwind classes for one property on one element have no safe order: use one, or `!`. This matters for the taller link box (54px, 48px on the left, 1rem).
- A display class on an element with the `hidden` attribute shows it. It matters for the link field, the PDF area, the panel's three boxes and the form while waiting.
- `.paper-block` is outside the layers too: replace it by classes on S2 (`DashboardCard.tsx` shows them). On a phone the form's card has 18px of padding.
- `max-width: 39.99rem` is `max-sm:`, `max-width: 56rem` includes 56rem itself. Touch screens: 16px in every box, 44px for "Cancel" at the top.
- With less motion the waiting card stands still: heading highlighted, honey at 45%, pot at `calc(45% - 20px)`.
- `LessonDetailEdit.test.tsx` and `AddLessonPage.test.tsx` are not changed.

## Done when

- `npm run lint`, `npm run format:check`, `npm test` and `npm run build` pass, with no test changed.
- `paper-form` is nowhere in `src/`, no class name in `lesson-form.css` is unused, and no component in the folder uses a class name that has no rule.
- No component file in the folder is above about 200 lines.
- The leader compares pictures of the old and the new app, light and dark, at 1280, 900, 700 and 390 px: S2 with a link, with each other way, with a PDF chosen, with a wrong file, filled in, with five topics and "New topic" open, after a failure of each kind, waiting (also with less motion), and for someone who may not add lessons; S3 edit mode, all three tabs, a word form open and with errors. They differ by a few pixels at most. The other screens do not change.
- Hover and focus looks of the boxes, level, topics, way cards and PDF area are as before.

## Tests

None new: no behaviour changes. `AddLessonPage.test.tsx`, `LessonDetailEdit.test.tsx` and `routes.test.tsx` find things by role and text, and must pass unchanged.

## Not in this piece

The rest of S3 (Clean-up 7). Any change to the look, the texts or how the screens work.

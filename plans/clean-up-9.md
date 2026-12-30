# Clean-up 9, first half: Tailwind's reset and lint for class names

**Goal:** the frontend starts from Tailwind's own reset (Preflight), as every Tailwind guide assumes, and a mistyped class name fails lint instead of silently giving nothing. Learners see no difference.

**From the docs:** [frontend.md](../docs/standards/frontend.md) "Styling"; [roadmap](../plans/roadmap.md) "Frontend clean-up": every screen looks as before, give or take a few pixels.

## Changes

- `src/styles/index.css`: import `tailwindcss/preflight.css` into the `base` layer, before `base.css`. The comment "No Preflight" goes.
- `src/styles/base.css`: drop what Preflight already does (`box-sizing`, the margin of `body`, `line-height` on `html`). Links keep their colour and underline.
- Elements that lived on the browser's own styling get a class for it. Known ones: the plain `<p>` and `<h1>` in `AddLessonPage`, `LessonLoadError`, `LoadError`, `QuizPage`, `QuizNotice` and `ReviewRunSection`; headings that never set a size or a weight (`WaitingCard`, `AddLessonForm`, the `h2` titles in `OverlayCard`); the `<p>` that `FieldError alert` renders through a variable (`TextFields.tsx`); lists; `<svg>` and `<img>` inside a line of text, which Preflight turns into blocks; borders, padding and colours of buttons and fields; the colour of placeholders.
- `.oxlintrc.json`: the plugin `oxlint-tailwindcss` with only its rule `no-unknown-classes`, as an error, with `src/styles/index.css` as its entry point.
  - The app keeps many classes in upper-case constants (`const BUTTON = "..."`, `const VARIANT = { primary: "..." }`), which the plugin does not read by default. Two settings make it, both with the pattern `^[A-Z][A-Z_]*$`: `variablePatterns` (texts, templates, arrays) and `lookupTablePatterns` (objects, nested ones too). Four names in the app hold other text and are left out by the pattern: `PATHS` (`Icon.tsx`), `MEANINGS` (`ProgressInfo.tsx`), `FILTERS_ID` (`LessonsPage.tsx`), `RING` (`Pager.tsx`; `RING_SVG` does hold classes).
  - Not read, tried: an array of objects, such as the `width` in both `COLUMNS`. That stays unchecked.
  - It is on for `src/**/*.tsx` without the tests, and for the `.ts` files that hold classes (`vocabTable.ts`, `sidebarItem.ts`, `sheet.ts`).
  - Chosen over `eslint-plugin-better-tailwindcss` because it accepts the plain CSS classes of `lesson-reading.css` without a list of exceptions.
- `package.json` and the lock file: `oxlint-tailwindcss` as a dev dependency.

## Tidy up

- Classes that only undid the browser's styling and do nothing now (`m-0`, `p-0`, `border-0`, `border-none`, `list-none` and the like) are removed where the element looks the same without them. Not where they undo another class, for example at a screen width (`max-sm:m-0`).
- Class texts in lower-case variables, which lint does not read: `note` (`QuizResult`), `prompt` (`QuestionCard`), `colours` and `speed` (`Spinner`), `place` (`PageError`), `size` (`PlayButton`, `Options`), `look` (`OtherWayCards`). The fixed texts move to upper-case constants at the top of the file, and the component picks one.
- Preflight makes `[hidden]` win over any display class. `[&[hidden]]:hidden` in `LinkField` and `PdfDrop` goes, and so do the three comments about it there and in `FilterDropdown`.
- The roadmap also names "the old CSS files removed": Clean-up 8 removed the last one. Nothing is left to do.

## Done when

- Every screen, S1 to S7, looks the same in the old and the new app: computed styles and positions compared element by element, light and dark, 1280 and 390 px, with hover, focus, open cards, errors and empty states. Among them: the sign-out card at 390 px, the discard card, a wrong file type in the PDF box and a failed save in the word form. Each difference left is listed with its reason.
- A mistyped class in a `className`, in an upper-case constant and in an object such as `VARIANT` each fail `npm run lint`; tried by hand, then taken back.
- `npm run lint`, `format:check`, `npm test`, `npm run build` and `check-mocks` pass.
- `frontend/CLAUDE.md` no longer says that the reset is off or that an unknown class gives no warning.

## Tests

No new ones: no behaviour changes, and no test compares how a screen looks. The existing tests keep passing unchanged. Lint runs on GitHub already, so there is no new check.

## Not in this piece

- The second half of Clean-up 9: lint limits on the length of files and functions and on complexity, splitting what is over them (`check-mocks.mjs`, `QuizPage`, `WordForm`), and the folders of `lesson-detail` and `quiz`.
- The colour of the tick on S6 in dark, which waits for Kim.
- Any other rule of the plugin.

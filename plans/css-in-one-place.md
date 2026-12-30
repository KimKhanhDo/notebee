# CSS in one place

**Goal:** all hand-written CSS except the quiz's and the review's is in `frontend/src/styles/`, so someone new finds it in one folder. Learners see no difference (a few pixels are fine).

**From the docs:** [roadmap](roadmap.md), "Frontend clean-up"; [frontend.md](../docs/standards/frontend.md), "Styling"; [general.md](../docs/standards/general.md), "Code" and "Comments".

## Changes

`src/theme.css`, `src/index.css` and the 7 CSS files beside the components (`TextFields`, `sidebar`, `dashboard`, `lesson-reading`, `lesson-form`, `lessons`, `sign-in`) go. `main.tsx` imports only `./styles/index.css`; no component outside `features/quiz/` imports CSS. `tailwindStylesheet` in `.prettierrc.json` points to the new file.

| File in `src/styles/` | Holds |
|---|---|
| `index.css` | The layer order and the imports (Tailwind, fonts, the files below), nothing else |
| `theme.css` | `@custom-variant dark`, the `@theme` blocks with their keyframes, `:root` and its dark values |
| `base.css` | `@layer base` (with `body { margin: 0 }`), and outside the layers, as now: `:focus-visible`, `main:focus-visible`, reduced motion |
| `paper.css` | `paper-block` and the utilities `ruled-*`, `ruled-sidebar`, `ruled-sign-in`, `squared` |
| `marks.css` | The utilities `pen`, `highlight`, `marker`, `brand-bee`, `highlighter-stroke` (words on S5), `highlighter-swipe` (S2's waiting card) |
| `controls.css` | The utilities `audio-bar`, `thin-scrollbar` (was `reading-scroll`), `option-tick` (S1's filters), `draw-ring` (S1's pager) |
| `lesson-reading.css` | S3's sticky parts, as plain CSS with the class names of today, because the rules reach across several elements |

- "Utility" means Tailwind's `@utility`, so variants work on it (`md:ruled-sidebar`). `paper-block` stays a plain class: only the quiz and the review use it, and Clean-up 8 removes it.
- `ruled-*` takes the distance between the lines: `ruled-[28px]` for `TextArea`, `ruled-[32px]` for the transcript. It draws only the lines (`background-image` and `background-attachment: local`); the paper under them is `bg-paper` on the element. `squared` works the same way. The transcript's line height becomes a class.
- What Tailwind already does is no longer written by hand: `visually-hidden` becomes `sr-only` everywhere, also in the quiz's components (only the class name changes there); `spinner` becomes `components/Spinner.tsx`, used by `LessonCard` (white on blue), `QuizNotice` and `SignInPage`, which draws the same ring today. It turns with Tailwind's own `spin` keyframes; S7 keeps its slower 1.6s ([screens.md](../docs/screens.md), S7), and `sign-in-spin` leaves the theme; the uneven corners of S5's strokes become `--radius-stroke` in the theme (`rounded-stroke`).

## Watch out

- **Layers.** These rules are outside Tailwind's layers today and beat every class on the same element. As utilities they are inside and may lose. For each one, check the other classes on its elements, and settle a clash by not setting the same property twice, never by relying on the order in the build. Known ones:
  - `TextArea` has `bg-paper`: see `ruled-*` above.
  - The audio bar must not show the ring of `:focus-visible`, which stays outside the layers: `focus-visible:shadow-none!` on the input.
  - `StreakCard`: a new learner's streak is grey, not red. Choose between `pen` and `font-hand text-ink-soft`, so the "!" can go.
  - The waiting card's heading is fully highlighted with reduced motion: a `motion-reduce:` class can do that now.
- **`source(".")`** in the import of Tailwind's utilities is relative to the file. From `styles/` it has to be `source("..")`, or no class is made.
- **Import order.** `main.tsx` imports the styles after the router, so the quiz's CSS comes before `paper-block` in the build, and `paper-block` wins where both set the padding. Keep the import where it is, or the padding on S4 and S6 changes.
- **Phone and wide:** `ruled-sidebar` applies from 48rem, `ruled-sign-in` has narrower lines below 48rem.

## Tidy up

- Comments in the moved CSS follow "Comments" in general.md: no introductions, no history ("chosen on 26/12"), nothing that repeats the next line. Reasons that the code cannot show stay.
- In Firefox the audio bar shows no focus: only `::-webkit-slider-thumb` has a ring. `::-moz-range-thumb` gets the same one (frontend.md: "focus is always visible").
- Comments in `.ts` and `.tsx` files that name a file that is gone (`lessons.css`...), or `theme.css` for the ring of `:focus-visible` (now in `base.css`), are corrected or, when not needed, removed. The other comments wait for the Read-through.

## Done when

- `git ls-files 'frontend/src/**/*.css'` lists `src/styles/` and the quiz's two files only. In `frontend/`, no comment names a CSS file that is gone, and no `className`, selector or comment uses an old class name: `visually-hidden`, `spinner`, `spinner--on-blue`, `lined`, `sidebar`, `transcript`, `reading-scroll`, `audio-player__bar`, `dashboard__streak`, `dashboard__word`, `dashboard__blank`, `sign-in__art`, `lesson-filters__option`, `pager__ring--hover`, `add-lesson-wait__swipe`. The `lined` prop of `TextArea` stays.
- In the built CSS, every utility above is there, with its dark, focus, hover and reduced motion rules.
- Every check under "Before a pull request" in frontend.md passes.
- S1, S2 (also the waiting card), S3 (reading, scrolled, editing), S5 and S7 look as before, in light and dark, at 390 px and on a laptop; S4 and S6 are opened once in each theme.

**Tests:** no new ones, because no behaviour changes. The existing ones keep passing, untouched.

**Docs (leader):** `styles/` in the folder table of frontend.md, `frontend/CLAUDE.md`, the roadmap and the log.

**Not in this piece:** `quiz.css` and `review.css` (Clean-up 8), Preflight (Clean-up 9), other comments and components (Read-through).

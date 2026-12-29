# Clean-up 2: Tailwind and stricter lint

**Goal:** Clean-up 3 to 8 can move each screen to Tailwind, using Notebee's own values, and lint catches more mistakes. A learner sees no difference.

**From the docs:** [ADR 0011](../docs/adr/0011-tailwind-for-styling.md); [frontend standards](../docs/standards/frontend.md), "Styling" and "Where code goes"; [general standards](../docs/standards/general.md), "Code".

## Changes

**Tailwind** (tried in a scratch copy, it builds):

- New dev packages: `tailwindcss` and `@tailwindcss/vite` (4.3.5), `prettier-plugin-tailwindcss` (0.8.1, puts classes in one order), `oxlint-tsgolint` (7.1.2000, lets Oxlint use types).
- `vite.config.ts`: add the `tailwindcss()` plugin. `.prettierrc.json`: add the Prettier plugin, with `tailwindStylesheet` pointing at `src/theme.css`.
- `src/theme.css`:
  - `@layer theme, base, components, utilities;`, then `tailwindcss/theme.css` in `theme` and `tailwindcss/utilities.css` in `utilities` with `source(".")`. **No Preflight** (Tailwind's reset): it would change screens that still use the old CSS. It comes in Clean-up 9.
  - Tailwind's own colours, text sizes, radii, fonts and shadows are cleared (`--color-*: initial` and so on), so only Notebee's exist.
  - `@theme inline` names every colour in the `:root` of `theme.css` as `--color-<same name>`, pointing at the variable, so dark mode keeps working. Also `--shadow-paper` (`--shadow`), `--font-sans` (`--font`), and the default transition (160ms, `--ease`).
  - `@theme static` holds the text sizes, radii (`--radius`, `-sm`, `-pill`), `--font-hand` and `--font-read` themselves, moved out of `:root` with their names unchanged, because the old CSS reads them. `static` keeps them all in the build.
  - `@custom-variant dark` follows `data-theme="dark"`.
  - The rules on bare elements (`*` box-sizing, `html`, `::selection`, `h1` to `h3`, `p`, `a`) go into `@layer base`: rules outside a layer beat Tailwind's classes, so `text-ink` on a link would do nothing. `:focus-visible` and the reduced motion rule stay where they are.
- The old class `block` becomes `paper-block` in the CSS and the components, because `block` is a Tailwind class (`display: block`). Any other old class with a Tailwind name is renamed the same way.

**Lint** (`.oxlintrc.json`), with type information on (`typeAware`):

- The type-aware rules of the two categories already in use. Off: `typescript/consistent-return` (an effect returns a cleanup only sometimes).
- Added: `no-misused-promises` (without its check on JSX attributes: `onClick={async ...}` is fine), `no-non-null-assertion`, `no-unsafe-assignment`, `-argument`, `-member-access`, `-return`, `-call`, `no-deprecated`, `import/no-cycle`, `import/no-duplicates`.
- A feature may not import from another feature (`no-restricted-imports`, for `src/features/**`). Exceptions: tests, and `lesson-detail` importing `lesson-form`, until Clean-up 7.
- In tests, `src/test/`, `src/mocks/` and `scripts/`, the rules on unsafe values (`no-unsafe-*`, including `no-unsafe-type-assertion`) and `no-non-null-assertion` are off: a wrong guess there fails a test, not a learner.
- Every finding is fixed in the code, about 60 in the app. No `oxlint-disable`, unless a browser API leaves no other way, with a comment saying why. Behaviour stays the same.
- `api/client.ts` returns every answer `as T`. That one line keeps its `as`, with an `oxlint-disable-next-line` and a comment: the answers follow the contract, and checking each one at runtime is not part of this piece. The error body above it is read as `unknown` and checked.
- Three findings are in tests (`lib/progress.test.ts:7`, `quiz/ReviewPage.test.tsx:59` and `:102`). The test-writer fixes them after the code, without changing what they check.

## Done when

- `lint`, `format:check`, `test`, `check-mocks`, `check-doc-links` and `build` pass.
- The built CSS defines every `var(--...)` it uses, except `--percent`, `--progress` and `--head-h`, which components set. The old rules are all there, unchanged apart from the moves and the rename above. Extra classes that Tailwind makes from words in `src/` are fine.
- A throwaway probe with `bg-paper text-md rounded shadow-paper dark:text-ink` builds to Notebee's values, and `bg-red-500` builds to nothing. The probe is not committed.
- A throwaway file with an unhandled promise, an `as` on unknown data and an import from another feature fails lint three times. Not committed.
- The leader opens the screens, light and dark, on a laptop and at 390 px: they look as before.

**Tests:** no new ones, because no behaviour changes. The existing tests must keep passing, unchanged but for the three lint findings. No new check on GitHub: lint only does more.

**Not in this piece:** the quiz's own values in `quiz.css` and `review.css` (Clean-up 8); the rules on `main` and the 6px corners of `:focus-visible`, which will beat Tailwind classes (Clean-up 3); moving any screen to Tailwind; Preflight; lint for unknown Tailwind class names (Clean-up 9, when the old classes are gone); limits on file length (after the long components are split).

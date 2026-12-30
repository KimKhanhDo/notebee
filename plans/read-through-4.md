# Read-through 4: remove the comments that are not needed

**Goal:** whoever reads the code sees only comments that tell them something the code cannot. Nothing changes for the learner: only comments change, and not one line of code.

**From the docs:** [general.md](../docs/standards/general.md), "Comments": what to write, what to leave out. It holds for tests, styling, settings and scripts too.

## Changes

Every comment in these files is measured against that section, one by one:

- **Coder:** `frontend/src/` (`.ts`, `.tsx`, `.css`) without the tests; `frontend/scripts/check-*.mjs` and `doc-links.mjs`; `frontend/vite.config.ts`, `.oxlintrc.json`, `index.html`; `.claude/hooks/*.mjs`; `.github/workflows/*.yml`; `.gitignore`.
- **Test writer:** `frontend/src/**/*.test.*`, `frontend/src/test/`, `frontend/scripts/*.test.mjs`.

Judge in this order; the first line that fits wins:

1. **Not touched:** what a tool reads (`// @vitest-environment jsdom`, `oxlint-disable`, `prettier-ignore`, `/// <reference>`, `@ts-expect-error`).
2. **Stays, as short as it can be:** a way around a browser, extension or package bug; a choice that looks wrong but is on purpose; a trap for the next person (a key that must not be typed by hand); a few words on a value whose name and type cannot say what it is (its unit, what a test value stands for). It sits beside the line it is about. A reason about a whole file may stay at its top, such as the limits in `.claude/hooks/roles.mjs` (the log points there), `translateGuard.ts` and `mocks/cancel.ts`.
3. **Goes:** everything else. That is an introduction, what the next line does, a heading inside a file, history and plans, what the docs already say, and a screen number beside a name that says it (`dashboard: "/", // S5`).

A long comment often holds one fact of line 2 inside an introduction: keep the fact, drop the rest. In doubt whether a reason is known elsewhere, keep it, shorter.

- **Behind the docs:** `types.ts`, `src/mocks/` and `lib/progress.ts` still follow the old contract. There a comment goes as "in the docs" only when the docs say the same as the code does today.
- **An empty `catch`** needs its reason: `frontend/index.html:14` has none and gets one.

## Tidy up

Nothing else, no renames and no splits. Headings go even when the file is then hard to follow; such a file is reported to the leader.

## Done when

- No comment in these files is of a kind "Comments" says to leave out.
- With comments and layout taken away, every changed file is the same as on `main` (the leader compares them with a script).
- Lint, format, tests, build, `check-mocks` and `check-doc-links` pass.
- No doc points at a comment that is gone.

**Tests:** none new, because no behaviour changes. The existing ones keep passing.

## Not in this piece

`frontend/src/features/quiz/` (Quiz and Review, tests and CSS included): Clean-up 8 rewrites it and follows the same rules. Lint limits: Clean-up 9.

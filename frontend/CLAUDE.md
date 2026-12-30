# Frontend

The rules for this code are in [docs/standards/frontend.md](../docs/standards/frontend.md), on top of [docs/standards/general.md](../docs/standards/general.md). Read both before changing code here. This page holds only what those rules and the code do not tell you.

## Prototype and standards

The prototype does not follow every standard yet. Until its clean-up piece in the [roadmap](../plans/roadmap.md) is done:

- What S6 shows before a review starts is still styled by hand, in `features/quiz/review.css`. The second half of Clean-up 8 moves it to Tailwind; new code uses Tailwind from the start.
- Tailwind knows only the values named in `src/styles/theme.css`: `bg-red-500` gives nothing, without a warning. Its reset (Preflight) is off until Clean-up 9, so headings, lists and buttons keep the browser's margins and borders unless a class removes them.
- Leave a space between a class name and `${`: Tailwind does not see the class in `` `rounded-sm${on ? " x" : ""}` ``, so it has no styling unless another file happens to use it too.
- Plain CSS rules win over Tailwind classes on the same element, because they are outside its layers: `review.css`, `.paper-block`, `lesson-reading.css`, and the ring of `:focus-visible` in `base.css`. An `@utility` is inside them and does not: do not set the same property with it and with another class on one element. When a component moves to Tailwind, take its old class off, and check the classes that stay for rules that used to lose.
- Buttons are `Button`, `ButtonLink` and `TextButton` (`components/Button.tsx`), a card over the page is an `OverlayCard`, and the boxes of a form are `TextInput`, `TextArea` and `SelectBox` (`components/TextFields.tsx`). `Button` and `LevelTag` still carry their old class name, without rules of its own, because screens not moved yet restyle them through it (`.review-lesson .level-tag`). When a screen moves, its rules for them go too: use `size`, `variant` or `className`.
- `features/quiz/` holds both S4 Quiz and S6 Review, because a review runs like a quiz (`QuizRunView`).
- `src/types.ts`, the mock and the quiz rules (`features/quiz/select.ts`, `lib/progress.ts`) follow the contract and rules from before the new plan. The docs are right, the code is behind: [api-contract.md](../docs/api-contract.md), "Changing the contract" lists the differences.

## Newer than your training data

React 19, React Router 8, TanStack Query 5, MSW 3, TypeScript 7, Vite 8, Vitest 5. Check the type definitions in `node_modules` before assuming an API. For example, MSW 3 uses `onUnhandledFrame`, and its Vite plugin `msw/vite` serves the worker, so no worker file is committed.

## Data from the API

A new endpoint or a new kind of change gets its key, query or `refresh` entry in `api/queries.ts` first. After a change, call the matching `refresh.*`.

## Touch screens

A `:hover` rule goes inside `@media (hover: hover)`, or a phone keeps it after a tap. Text in a field is at least 16px under `@media (pointer: coarse)`, or iPhone Safari zooms in when it is tapped.

## Tests

- Screen tests start with `// @vitest-environment jsdom` (the default is node) and render through `renderRoutes` from `src/test/render.tsx`: memory router, fresh query client, fresh mock database.
- A test that uploads a file builds it with `File` from `node:buffer`: under jsdom the request goes through Node's fetch, which cannot send jsdom's `File`.

## Mock API

Read [src/mocks/README.md](src/mocks/README.md) before changing the mock or its data, or when a test needs another signed-in person, a delay or a failure. After any edit to `src/mocks/data` or `src/mocks/raw`, `npm run check-mocks` must print "No errors".

## The edit hook

`.claude/hooks/after-edit.mjs` runs after every Edit and Write: it rejects em dashes, formats and lints the file, runs `tsc`, and checks the mock data when that changed. It reformats the file, so read it again before an edit whose old text it may have changed. During a change across several files, its `tsc` errors can come from files not updated yet; run `npx tsc` once the change is complete.

It needs `frontend/node_modules`: run `npm ci` in `frontend/` first in a fresh copy.

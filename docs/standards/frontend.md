# Frontend standards

Rules for the code in `frontend/`, on top of the [general ones](general.md). How each screen behaves is in [screens.md](../screens.md).

**Built with:** React, TypeScript, Vite, React Router, TanStack Query (loading and caching data) and Tailwind. Tests use Vitest, Testing Library, MSW (the mock API) and Playwright (screenshots).

The prototype does not follow all of this yet. The "Frontend clean-up" stage in the [roadmap](../../plans/roadmap.md) brings it in line; new code follows it from the start.

## Where code goes

Code is grouped by **feature**, not by kind of file. Everything about the quiz sits together.

| Folder in `src/` | Holds |
|---|---|
| `features/<name>/` | One screen: its page, the parts only it uses, and their tests |
| `components/` | Components used by two or more features |
| `lib/` | Plain functions used by two or more features |
| `api/` | The only code that talks to the server |
| `mocks/` | The mock API and its made-up lessons |

- New code starts in the feature that needs it, and moves to `components/` or `lib/` when a second feature does.
- A feature does not import from another feature.
- A test sits beside the file it tests: `filters.ts`, `filters.test.ts`.

## Components

- **One job each.** A page fetches data and lays out its parts; the parts show what they are given. Above about 200 lines, look for a part to take out.
- **Rules stay out of components.** Filtering, picking and checking are plain functions in their own `.ts` file.
- **Do not store what can be worked out.** With `answers` in state, the score is calculated, not kept as a second state that can fall out of step.
- **`useEffect` is for things outside React:** a timer, a browser event, the page title. It is not for working out values, and not for reacting to a click: do that in the click handler.
- **What belongs in the address stays in the address:** the search, the filters and the page number, so that Back and a copied link work.

## Data from the server

- Components never call `fetch`. Requests live in `api/client.ts`; what is cached, and what is refreshed after a change, lives in `api/queries.ts`.
- Server data stays in TanStack Query. It is not copied into `useState`, except as the starting value of a form.
- Types follow [openapi.yaml](../openapi.yaml). Decide what to do from an error's `code`, never from its message.
- Every screen handles all four cases: loading, failed, empty and full.

## Styling

- **Tailwind classes, using Notebee's own values.** Colours, sizes and fonts are named once in the theme. Write `bg-paper`, not `bg-[#fbfbf8]`.
- Colours have a light and a dark value under one name, so a component does not need its own dark mode rules.
- When the same group of classes appears again and again, make a component, not a new CSS class.
- Hand-written CSS is only for what Tailwind cannot do well, such as the ruled paper, with a comment saying why.
- The look follows [screens.md](../screens.md), "Look and feel". A visual change is shown to Kim as a mock-up before it is built.

## For everyone, on every device

- **The right element first:** a `<button>` does something, a link goes somewhere, a field has a label. Add ARIA only when HTML has no element for the job.
- Everything works with the keyboard, and focus is always visible. A card over the page takes the focus, closes on Escape, and gives the focus back.
- Text has a contrast of at least 4.5 to 1. Colour is never the only sign: a wrong answer is red and has a cross.
- Movement stops for people who turned off motion on their device.
- On touch screens, changes on hover apply only with a mouse, text in a field is at least 16 px, and things to tap are about 44 px tall.
- Check every screen at 390 px (an iPhone) and on a laptop, in light and dark.

## Tests

| Kind | Checks | Tool |
|---|---|---|
| Rules | The plain functions: picking questions, checking answers | Vitest |
| Screens | What a learner can see and do, on the mock API | Testing Library |
| Screenshots | That the look has not changed by accident | Playwright |

- Find things the way a person does: by role, label or text, never by class name.
- Screenshots are never kept in git. `npm run screenshots` takes pictures of the app before the branch and of the app now, on the same machine, and fails when a single pixel differs. No difference and no new state can pass yet; how they will is settled before the first new screen ([roadmap](../../plans/roadmap.md), "New screens").
- Mock data follows the same contract and [content rules](../ai-content.md) as real data. After changing it, run `npm run check-mocks`.

## Before a pull request

From `frontend/`, all of these pass:

```sh
npm run lint
npm run format:check
npm test
npm run build
npm run screenshots   # when the app or its screenshots changed; about 5 minutes
```

The screenshots need their browsers once: `npx playwright install chromium webkit`.

GitHub runs them again on every pull request, together with `npm run check-mocks` and `npm run check-doc-links` ([checks.yml](../../.github/workflows/checks.yml)). A pull request that fails cannot be merged.

Lint is Oxlint and formatting is Prettier. ESLint is the more common choice, but its TypeScript plugin does not support TypeScript 7 yet. Oxlint covers the same ground here: TypeScript, React hooks, accessibility and imports.

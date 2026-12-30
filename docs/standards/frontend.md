# Frontend standards

Rules for the code in `frontend/`, on top of the [general ones](general.md). How each screen behaves is in [screens.md](../screens.md).

**Built with:** React, TypeScript, Vite, React Router, TanStack Query (loading and caching data) and Tailwind. Tests use Vitest, Testing Library and MSW (the mock API).

The types and the mock API do not follow all of this yet; Screens 1 in the [roadmap](../../plans/roadmap.md) brings them in line.

## Where code goes

Code is grouped by **feature**, not by kind of file. Everything about the quiz sits together.

| Folder in `src/` | Holds |
|---|---|
| `features/<name>/` | One screen: its page, the parts only it uses, and their tests |
| `components/` | Components, and hooks, used by two or more features |
| `lib/` | Plain functions used by two or more features |
| `api/` | The only code that talks to the server |
| `types/` | The types of what the server sends and gets, one file for each subject |
| `constants/` | Fixed values used in more than one place: status codes, API and page paths, limits, times |
| `styles/` | The theme (colours, sizes, fonts) and all hand-written CSS |
| `mocks/` | The mock API and its made-up lessons |

- New code starts in the feature that needs it, and moves to `components/` or `lib/` when a second feature does.
- A feature does not import from another feature.
- A feature with many files gets subfolders by subject, one level deep, such as `run/` and `review/` in `quiz/`. They may import from each other. The page, and what belongs to no single subject, stays at the top.
- **Fixed values are named once.** Write `HTTP_STATUS.NOT_FOUND`, not `404`, and `PAGE_PATHS.lesson(id)`, not `/lessons/${id}`. A value that only one feature uses stays in that feature. Tailwind classes, and texts used once, stay where they are.
- A test sits beside the file it tests: `filters.ts`, `filters.test.ts`.

## Components

- **One job each.** A page fetches data and lays out its parts; the parts show what they are given. Lint stops a file over 200 lines, a function over 150, and a function with too many branches (`complexity`, over 15). Then look for a part to take out; do not raise the limit. Test files have no limit on length.
- **Three kinds of code, kept apart.** For the quiz, that means:

  | Kind | Where | Example |
  |---|---|---|
  | Rules | Plain functions in their own `.ts` file | Is this answer right? |
  | Data and state | Hooks | Load the run, save an answer |
  | Looks | Components | Show the question and its options |

- **A part gets what it needs through its props**, and says what happened through a callback such as `onAnswer`. It does not know where the data comes from, so it can be used and tested on its own.
- **Do not store what can be worked out.** With `answers` in state, the score is calculated, not kept as a second state that can fall out of step.
- **`useEffect` is for things outside React:** a timer, a browser event, the page title. It is not for working out values, and not for reacting to a click: do that in the click handler.
- **What belongs in the address stays in the address:** the search, the filters and the page number, so that Back and a copied link work.

## Data from the server

- Components never send a request themselves. Requests live in `api/client.ts`; what is cached, and what is refreshed after a change, lives in `api/queries.ts`.
- `api/http.ts` is the only file that uses axios. `http.get`, `post`, `patch` and `delete` give back the answer's body, so nobody unwraps it again, and an error from the server arrives as an `ApiError`.
- Server data stays in TanStack Query. It is not copied into `useState`, except as the starting value of a form.
- Types follow [openapi.yaml](../openapi.yaml). Decide what to do from an error's `code`, never from its message.
- Every screen handles all four cases: loading, failed, empty and full.

## Styling

- **Tailwind classes, using Notebee's own values.** Colours, sizes and fonts are named once in the theme. Write `bg-paper`, not `bg-[#fbfbf8]`.
- Colours have a light and a dark value under one name, so a component does not need its own dark mode rules.
- When the same group of classes appears again and again, make a component, not a new CSS class.
- Hand-written CSS is only for what Tailwind cannot do well, such as the ruled paper. It lives in `styles/`, as a Tailwind `@utility`, so it is used like any other class: `ruled-[28px]`, `md:ruled-sidebar`. Only rules that reach across several elements are plain CSS, such as the parts of a lesson that stay at the top (`lesson-reading.css`).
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

- Find things the way a person does: by role, label or text, never by class name.
- Paths and limits are typed out in tests, not taken from `constants/`: the app and the mock share those values, so only a test notices a wrong one. Status codes use `HTTP_STATUS`.
- No test compares how a screen looks. After a change in styling, open the screens it touches. A few pixels of difference are fine; Kim reports what looks wrong in daily use.
- Mock data follows the same contract and [content rules](../ai-content.md) as real data. After changing it, run `npm run check-mocks`.

## Before a pull request

From `frontend/`, all of these pass:

```sh
npm run lint
npm run format:check
npm test
npm run build
```

GitHub runs them again on every pull request, together with `npm run check-mocks` and `npm run check-doc-links` ([checks.yml](../../.github/workflows/checks.yml)). A pull request that fails cannot be merged.

Lint is Oxlint and formatting is Prettier. ESLint is the more common choice, but its TypeScript plugin does not support TypeScript 7 yet. Oxlint covers the same ground here: TypeScript, React hooks, accessibility and imports. It reads the types too (`oxlint-tsgolint`), so it finds a promise nobody waits for, or an `as` that silences an error. Prettier puts Tailwind classes in one order.

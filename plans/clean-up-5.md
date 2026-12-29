# Clean-up 5: the Lessons screen

**Goal:** S1 Lessons is styled with Tailwind and cut into parts with one job each. Learners see the same app, give or take a few pixels.

**From the docs:** [frontend.md](../docs/standards/frontend.md), "Components", "Styling" and "For everyone, on every device"; [frontend/CLAUDE.md](../frontend/CLAUDE.md), "Prototype and standards"; [screens.md](../docs/screens.md), S1. Where screens.md describes something the app does not do yet (such as shared lessons), the app stays as it is today.

## Changes, in `frontend/src/`

1. **`features/lessons/`**
   - `LessonsPage.tsx` keeps the data, the address, the head's measured height (`--head-h`) and the layout. New: `LessonsBar.tsx` (search box, the phone's "Filters" button with its count, "Add lesson") and `NoMatch.tsx`.
   - `LessonFilters.tsx` keeps `LessonFilterColumn` and `pick`. New: `FilterGroup.tsx` (a radio group, or a drop-down list of radios) with its effects unchanged.
   - `LessonRow.tsx` and `Pager.tsx` stay one file each. The status pill's three looks become a map from `status.kind` to classes, as in `Button.tsx`.
   - The measures several parts share (`--filters-w`, `--margin-x`, `--text-x`, `--row-h`, `--pager-h`) are set on the outer `section`, with their phone values.
   - The order of the elements, the hidden words for screen readers and every `aria-` attribute stay as they are.
2. **`lessons.css`** keeps only what Tailwind cannot do well, each with a comment: the pager's ring that draws itself under the pointer (slow in, quick out). If something else turns out unreadable as classes, it may stay too, with the reason.
3. **Page width and top**: `body:has(.lessons) main` goes. S1's outer `section` gets `data-wide`, which `MAIN` in `routes.tsx` knows already, and `data-flush-top`, for which `MAIN` gets `has-data-flush-top:pt-0`. Update the comment above `MAIN`.
4. **Buttons**: the rules `.lessons__note .button` and `.lessons__note .link-button` go; use `className`. The classes `button` and `link-button` stay in `Button.tsx` until Clean-up 9.

Watch out:

- Preflight is off: headings, paragraphs, lists, `fieldset`, `legend` and buttons need their margins, padding, borders and font set.
- `:focus-visible` in `theme.css` sets `box-shadow` outside Tailwind's layers, so it wins over classes. The search field (no ring of its own, its box turns blue) and the row (a 2px blue line inside, square corners) need `!`.
- Two Tailwind classes for the same property on one element have no safe order: use one, or `!`.
- `max-width: 47.99rem` is `max-md:`. On a phone the title, bar and caps leave the head (`display: contents`), the open filter column is `block`, not `flex`, and the row shows title and date, then the status, then the description.
- The filter list is hidden with the `hidden` attribute: a display class on it would show it.
- Hover looks only with a mouse. Tailwind's `hover:` does that already.
- `TextButton` sets `text-blue` and `[font:inherit]` itself, so the colour and weight of "Clear search" need `!`.
- Two things no picture or test shows: the tick on the chosen filter keeps its empty alt text for screen readers, with the plain tick as fallback for older browsers; and the old list cannot be pressed while a new one loads (`aria-busy`).
- The rules for reduced motion at the end of the file are not needed: `theme.css` sets every duration to 0.

## Done when

- `npm run lint`, `npm run format:check`, `npm test` and `npm run build` pass, with no test changed.
- No class name in `lessons.css` is unused, and no component in the folder uses a class name that has no rule.
- No component file in the folder is above about 200 lines.
- The leader compares pictures of the old and the new app: S1 (full page, several pages, scrolled, filtered, drop-down open, nothing found, empty, loading, failed, phone filters open), light and dark, 1280 and 390 px, and at 700 and 900 px. They differ by a few pixels at most. The other screens do not change.
- Hover and focus looks of the search box, rows, filters and pager are as before.

## Tests

None new: no behaviour changes. `LessonsPage.test.tsx` and `routes.test.tsx` find things by role and text, and must pass unchanged.

## Not in this piece

`.visually-hidden` and the other shared classes keep their rules, because other screens use them. Any change to the look, the texts or how the screen works.

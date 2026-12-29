# Clean-up 3: the parts every screen shares

**Goal:** the sidebar, the buttons and the cards that open over the page are styled with Tailwind and are components of their own. Learners see the same app, give or take a few pixels. Clean-up 4 to 8 can then move one screen at a time.

**From the docs:** [frontend.md](../docs/standards/frontend.md), "Styling" and "Components"; [frontend/CLAUDE.md](../frontend/CLAUDE.md), "Prototype and standards"; [screens.md](../docs/screens.md), "Sidebar" and "Look and feel".

## Changes, in `frontend/src/`

1. **`components/Button.tsx`**: `Button` and `ButtonLink` (a React Router `Link`), with `variant` (`primary` | `quiet` | `danger` | `dangerQuiet`) and `size` (`normal` | `small` | `compact`: 44px on a phone; 36px high, padding 6px 16px, 0.92rem and 10px corners from 48rem). `TextButton` replaces `.link-button`. Every use in all screens moves to them.
   - Screens not moved yet restyle buttons through `.x .button` (dashboard, S1, S3, S4). So the components also carry the class `button` (`link-button` for `TextButton`), which has no rules of its own any more. Clean-up 9 removes it, once nothing selects it. Say so in a comment.
   - Text size and line height are inherited from the parent today (`font: inherit`). Keep that.
   - All three take an extra `className`. "Restart" and "Show answers" in `QuizResult` pass `button--soft` through it until Clean-up 8; `lessons__add`, `review-go__start`, `quiz-panel__back`, `grammar-fields__delete` and `add-lesson-wait__cancel` stay too.
   - Old rules that lose to `.button` today would start to win. Remove those declarations: `padding-inline` of `.lessons__add` (`lessons.css`), and `min-height`, `font-size` and `font-weight` of `.review-go__start` (`review.css`).
2. **`components/OverlayCard.tsx`**: the dimmed page, the card, its title, the focus on open and Escape. Used by "Sign out?", the phone's theme card and `DiscardAsk`.
   - "Sign out?" and theme: phone only, just above the bottom bar. "Sign out?" leaves the bar undimmed and usable; the theme card covers it. `DiscardAsk`: also in the middle of a wide screen, with the page blurred.
   - What opens focused, and where the focus goes on closing, stays as it is now.
   - `.dashboard h2` is outside Tailwind's layers and would win over the theme card's title: use `!` on those classes, with a comment.
3. **`components/Sidebar.tsx`**, taken out of `routes.tsx`, with its "Sign out" parts in `components/SignOut.tsx`. They stay where they are in the page: the button in the last `li`; the error inside `<nav>`, after the list; the dimmed page and the card outside `<nav>`, straight after it, because the bar is a stacking context and would otherwise be dimmed too. The current item is styled by `aria-current`. The ruled paper stays hand-written in `components/sidebar.css`, with a comment saying why. `routes.tsx` keeps the layout: `main`, `.app` and `.skip-link` become classes there. The `main` rule also reaches S7's own `<main>`: S7 must not change.
4. **`ThemeChoice.tsx`** (split into `ThemeSwitch.tsx` and `ThemeButton.tsx`), **`PageError.tsx`**, **`Loading.tsx`**, **`LevelTag.tsx`**: Tailwind, and their `.css` files go. `LevelTag` keeps its class name for S3 and S6, as `Button` does. Keyframes go in the theme.
5. **`theme.css`**: names for the scrim colour and the card's shadow. In `:focus-visible`, the 6px corners move to `@layer base`, so a rounded element keeps its corners while focused; the ring stays outside the layers, so it wins over any shadow. Two visible effects, both wanted: focused elements keep their own corners, and quiet buttons get a focus ring, which their outline hides today.
6. Delete the CSS this leaves unused in `theme.css`, `index.css` and `lesson-detail.css` (`.discard-*`), and what nothing uses already: `.page-header__actions`, `.review-choice`.

## Done when

- `npm run lint`, `npm run format:check`, `npm test`, `npm run build` pass, with no test changed.
- No rule in the CSS files names a class that this piece removed.
- No file made or split here is above about 200 lines.
- The old and the new app, compared element by element by the leader (S1 to S7, the three cards, light and dark, 1280 and 390 px), differ by a few pixels at most, except for the focus effects in 5.
- The leader opens each of the three cards with the keyboard and closes it with Escape: the focus starts on the current theme, "Cancel" and "Keep editing", and returns to the button that opened the card.

## Tests

None new: no behaviour changes. `routes.test.tsx`, `ThemeChoice.test.tsx`, `PageError.test.tsx`, `SignInPage.test.tsx` and `LessonDetailEdit.test.tsx` cover the sidebar, opening and closing the cards, and Escape. They do not cover where the focus goes for every card, so the leader checks that by hand.

## Not in this piece

`.paper-block`, `.tag`, `.spinner`, `.page-header`, `.visually-hidden`, `.field-*`, `.pen`, `.highlight`, `.brand-bee`: they move with the screens that use them. The dashboard's (i) card (Clean-up 4), the layout of any screen, and every look change the docs describe but the app does not have yet: the cards over the page (screens.md, "Look and feel": 30% dimmed and blurred, no border), the Delete button and the error card. The cards keep today's line, shadow, dimming and blur. Screens 5 brings the agreed look, together with the Share card.

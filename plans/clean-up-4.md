# Clean-up 4: sign in and the dashboard

**Goal:** S7 Sign in and S5 Dashboard are styled with Tailwind and cut into parts with one job each. Learners see the same app, give or take a few pixels.

**From the docs:** [frontend.md](../docs/standards/frontend.md), "Components" and "Styling"; [frontend/CLAUDE.md](../frontend/CLAUDE.md), "Prototype and standards"; [screens.md](../docs/screens.md), S5 and S7. Where screens.md describes something the app does not do yet (S7's phone layout and new texts, the new meaning of "Learned words"), the app stays as it is today.

## Changes, in `frontend/src/`

1. **S7, `features/sign-in/`**: `SignInPage.tsx` keeps the sign-in logic and the layout. New: `SignInArt.tsx` (the three pictures on ruled paper) and `GoogleMark.tsx`.
   - `sign-in.css` keeps only the ruled paper with its margin line (32px lines, 28px on a phone), with a comment saying why. The drifting bee and the slow ring become `--animate-*` entries with their keyframes in `theme.css`, next to the loading ones.
   - The Google button is white in light mode and paper in dark mode and while busy. Its focus look (blue inner line plus the ring) needs `!`, because `:focus-visible` in `theme.css` is outside Tailwind's layers.
2. **S5, `features/dashboard/`**: `DashboardPage.tsx` keeps loading, failure, the greeting and the grid. New: `ContinueCard.tsx` (Continue, Start here, Welcome back), `StreakCard.tsx` (with the red-pen circle), `ProgressCard.tsx` (numbers and chart, with `ProgressInfo`), `NextUpCard.tsx`, and `DashboardCard.tsx`: the paper block with its `h2` and `aria-labelledby` that they share.
   - `dashboard.css` keeps only what Tailwind cannot do well, each with a comment: the squared paper of the streak and the highlighter strokes of the words (their gradients, uneven corners and tilts).
   - The order of the elements, the hidden words for screen readers and every `aria-` attribute stay as they are.
3. **Width**: `body:has(.dashboard) main` goes. `MAIN` in `routes.tsx` gets `has-data-wide:max-w-[76rem]`, and S5's outer `section` gets `data-wide`. Update the comment above `MAIN`.
4. **Buttons**: `Button.tsx` gets the size `medium`: 40px high, 44px with a coarse pointer, padding 8px 18px, `text-sm`, `rounded-sm`. S5 uses it everywhere but for "Review", which is `normal`, full width, in weight 800. The `.dashboard .button` rules go. The class `button` itself stays until Clean-up 9.
5. **`OverlayCard.tsx`**: without `.dashboard h2` the `!` in `coverBar.title` and its comment go. The Theme card's title must look the same (weight 800, line height, colour, margins).
6. **`index.css`**: `.page-header` and `.tag` go, because only S5 uses them; so does the empty "S5 Dashboard" comment.

Watch out: Preflight is off, so headings, paragraphs and lists need their margins and sizes set. Two Tailwind classes for the same property on one element have no safe order: use one, or `!`.

## Done when

- `npm run lint`, `npm run format:check`, `npm test` and `npm run build` pass, with no test changed.
- No class name in `sign-in.css`, `dashboard.css` or `index.css` is unused, and no component in the two folders uses a class name that has no rule (but for `button`).
- No component file in the two folders is above about 200 lines.
- The leader compares pictures of the old and the new app: S5 (with a lesson to continue, welcome back, new learner, loading, failed, (i) card, Theme card) and S7 (signed out, signing in, refused, not reachable, error), light and dark, 1280 and 390 px, and S5 at 700 and 900 px. They differ by a few pixels at most. S1 to S4 and S6 do not change.
- The Google button, "Try again" and the (i) button show their hover and focus looks as before. One difference is wanted: a Google button that has both the focus and the mouse now shows the focus look.

## Tests

None new: no behaviour changes. `SignInPage.test.tsx`, `DashboardPage.test.tsx`, `ThemeChoice.test.tsx` and `routes.test.tsx` find things by role and text, and must pass unchanged.

## Not in this piece

`.paper-block`, `.pen`, `.brand-bee`, `.visually-hidden` and `.spinner` keep their rules, because other screens still use them. S5 and S7 may go on using `.pen`, `.brand-bee` and `.visually-hidden`; S5's cards use Tailwind in place of `.paper-block`. Any change to the look or the texts.

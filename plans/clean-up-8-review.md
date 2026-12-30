# Clean-up 8, second half: Review

**Goal:** nothing changes for the learner. For whoever works on the code: what S6 shows before a review starts is styled with Tailwind, and its page is split into parts with one job each.

**From the docs:** [screens.md](../docs/screens.md), "S6 - Review" (layout, S6-AC2, AC4, AC7, AC9); [frontend.md](../docs/standards/frontend.md), "Components" and "Styling"; [general.md](../docs/standards/general.md), "Code" and "Comments".

## Changes

All in `frontend/src/`. New files are in `features/quiz/`.

- `ReviewPage.tsx`: keeps only which of the two parts shows, and the last request, so that the choices come back as they were.
- `ReviewChoices.tsx`: loads the counts and the lessons, handles loading and failed, holds what is picked, and lays out the form: title, the line for new learners, the cards, the lessons, the kind and "Start".
- `ReviewChoiceCards.tsx`: the fieldset "What to review" with its four cards.
- `ReviewLessonPicker.tsx`: the fieldset "Tick the lessons to review".
- `ReviewRunSection.tsx`: the run, moved out of the page as it is.
- `reviewOptions.ts`: the names, texts and pictures of the four choices, and `choiceLabel(choice)`. (Not `reviewChoices.ts`: this Mac's disk ignores capitals, so it would clash with `ReviewChoices.tsx`.)
- `reviewRules.ts`: the rules, as plain functions. `counts` is `ReviewWordCounts`; `lessons` is always the `READY` ones, filtered once in `ReviewChoices.tsx` with `readyLessons(lessons)`:
  - `readyLessons(lessons)`;
  - `isAvailable(choice, counts, lessons)`: the three counted choices need at least 1 word, "Pick lessons" at least 1 lesson;
  - `openingChoice(counts)`: "My mistakes", or "Everything I've studied" when that has no words;
  - `canStart(choice, counts, lessons, tickedIds)`: the choice is available and has at least 1 word; for "Pick lessons", 1 word with a fresh question (`vocabCount - staleVocabCount`) in the ticked lessons;
  - `hasAnsweredNothing(counts)`: shows the line for new learners.
- `review.css` is deleted. Its deeper shadow becomes `--lift` (light and dark) in `styles/theme.css`, used as `shadow-lift`, the way `--shadow` is `shadow-paper`.
- `.paper-block` is deleted from `styles/paper.css`. Cards use `rounded-(--radius) bg-paper shadow-paper` and `p-(--pad)`.
- `LevelTag`: the class name `level-tag` and its comment go. S6 passes its size through `className`.

## Tidy up

- `ReviewPage.tsx` holds four jobs, and rules inside a component.
- Its introduction and the comments that repeat the code or the docs go. The reasons that stay: the radio covers the card so a tap anywhere picks it, a faded card is never shown as chosen, and the tick box is square because several can be ticked.

## Easy to get wrong

- `.paper-block` wins over the paddings in `review.css` today, so the four cards and the lessons box have 24px on every side at both widths: keep that. The other phone values in `review.css` do apply (gap, picture and text sizes, the place of the "ticked" count).
- The tick in the tick box is white in dark too: `text-[#fff]`, because `text-white` does not exist here and `text-on-blue` is dark there.
- Which rule wins today: on a ticked row the hover ring does not show, and focus wins over both ticked and hover. On a card, focus shows the ring and the deeper shadow together.
- A faded card that S6 falls back to (new learner) is checked but keeps the normal shadow, stays down and has an empty ring. A faded card's picture does not turn on hover.
- `translate-*` and `rotate-*` set their own CSS properties, not `transform`: name them in the transition.
- Preflight is off: margins, borders and list styles of `fieldset`, `legend`, `ul`, `p` and `input` need a class.
- With motion turned off on the device, the chosen card still lifts, without gliding. `base.css` does that for the whole app, so no `motion-reduce:` class is needed.
- What S6 does stays as it is, also after a "Restart" that fails.

## Done when

- No `review.css`, `paper-block` or `level-tag` is left in `frontend/src/`.
- No component in the new files is longer than about 100 lines, and no rule about words or choices is inside one.
- S6 looks the same as on `main`, compared element by element: the choices, a card and a row with hover, focus and ticked, a new learner, and "Pick lessons", in light and dark, at 1280 and 390 px. S4 and S3's level tag too.
- `npm run lint`, `format:check`, `test`, `build` pass, with no test changed.

## Tests

None new: no behaviour changes, and `ReviewPage.test.tsx` covers the choices, the opening choice, the picked lessons, "Start" and "Change what to review" through the page. None becomes unnecessary.

## Not in this piece

- Clean-up 9: Preflight, lint for unknown class names, limits on length.
- The new rules for picking questions, and lessons shared by others (Screens 1, 2 and 5).

# Read-through 2: long files with several jobs, split

## Goal

Every file outside Quiz, Review and the mock has one job, so someone new can find a thing by its file name. A learner sees no difference: same look, same words, same behaviour.

## From the docs

- [general.md](../docs/standards/general.md), "Code": one job each, rules in plain functions, say each thing once.
- [frontend.md](../docs/standards/frontend.md), "Where code goes" and "Components": rules, data and looks kept apart; a page fetches and lays out its parts; look for a part to take out above about 200 lines.

## Changes

All paths are in `frontend/src/`. Code moves as it is: no Tailwind class, text, ARIA attribute, order of elements or timing changes. A name here is where its job goes; its props are for the coder to choose.

**Lessons (`features/lessons/`)**

- `LessonsPage.tsx` keeps the address (filters, page number), the "Filters" button's state and the layout. Taken out:
  - `useLessonList.ts`: the list query, with the old rows kept while a new list loads, the repeated check while a quiz is made, and which filters the list on screen belongs to (`shownFor`, `noMatch`).
  - `useHeadHeight.ts`: measures the sticky head into `--head-h`.
  - `LessonSheet.tsx`: the ruled sheet, with loading, failed, no match, no lessons, rows and pager.
- `note.ts` becomes `sheet.ts`: `NOTE` and `MARGIN_LINE`, the classes the parts of the sheet share.
- `FilterGroup.tsx` is two components behind a `dropdown` switch. It becomes `FilterGroup.tsx` (the group with its heading), `FilterOptions.tsx` (the radio buttons) and `FilterDropdown.tsx` (the button, the list that opens, focus and keys). The `dropdown` prop goes.
- `LessonFilters.tsx` is renamed `LessonFilterColumn.tsx`, after its component. Its rule `pick` moves to `filters.ts` as `optionsFor`.
- `filters.ts` gets `countChosen(filters)`: how many of level, topic and series are set. This is worked out in three places today (the page, the column, `NoMatch.tsx`).

**Add lesson (`features/lesson-form/`)**

- `AddLessonPage.tsx` keeps the check that the person may add lessons. Taken out:
  - `AddLessonForm.tsx`: the form's state and layout, and the waiting card.
  - `useCreateLesson.ts`: sending, cancelling, opening the new lesson, the failure of the last try.
  - `failure.ts`: the `Failure` type and `failureOf(error, source)`, the rule for which message to show.
  - `FailureNote.tsx`: the red note.
- As today, the form is on screen while the app is still finding out who is signed in, and it is not lost when that answer is refreshed.

**Sign in (`features/sign-in/`)**

- `SignInPage.tsx` keeps the layout and the move to the next page when already signed in. Taken out:
  - `useSignIn.ts`: checking who is signed in, signing in, trying again. It gives `busy`, `refusal` (not invited) and `failure` (anything else), without ternaries inside ternaries.
  - `SignInButton.tsx` and `SignInNote.tsx`: the button, and the line or note under it.

**Dashboard (`features/dashboard/`)**

- `AnswersChart.tsx`: the chart, taken out of `ProgressCard.tsx`, with one small component for a day.

**The app's frame**

- `Layout.tsx`: the layout with the sidebar and "Skip to content", taken out of `routes.tsx`. It stays in `src/`, beside the routes, because it needs `signInUrl` from a feature and `components/` must not import one.
- `sessionEnded.ts`: taken out of `routes.tsx`. `router.tsx` no longer passes it on; `main.tsx` and `test/render.tsx` import it directly.
- Comments that send the reader to `routes.tsx` for `data-wide` and the like name `Layout.tsx`.

**`lib/lesson.ts` goes.** What one feature uses moves there:

| Goes to | Holds |
|---|---|
| `lib/levels.ts` | `LEVELS` |
| `lib/parseBold.ts` | `TextPart`, `parseBold` |
| `lib/partOfSpeech.ts` | `PARTS_OF_SPEECH`, `partOfSpeechLabel` |
| `lib/youtube.ts` | `youtubeEmbedUrl` |
| `features/lesson-detail/boldTerms.ts` | `boldTerms` and its two helpers |
| `features/lesson-detail/groupVocab.ts` | `VocabGroup`, `groupVocab` |
| `features/lesson-detail/playerSource.ts` | `PlayerSource`, `playerSource` |
| `features/lesson-detail/sourceDisplay.ts` | `sourceDisplay` |

`isDialogue`, one line with one user, moves into `Transcript.tsx`.

**`api/client.ts`** keeps the requests and `LessonFilters`, the values one of them takes. `deviceTimeZone` moves to `api/deviceTimeZone.ts`, and `toSearchParams`, which the Lessons page uses too, to `lib/searchParams.ts`.

## Tidy up

In the files above, comments that only introduce a file, repeat the next line, or tell history or plans ("P3", "P4") go. Comments that give a reason stay with the code they explain. New files get no introduction. The rest of the comments wait for Read-through 4.

## Done when

- None of the files named above does two unrelated jobs, and none is longer than about 200 lines.
- `lib/lesson.ts`, `lib/lesson.test.ts`, `note.ts` and `LessonFilters.tsx` are gone, and nothing passes on an export from another file.
- Lint, format, tests, build, `check-mocks` and `check-doc-links` pass.
- In the browser, S1, S2, S5, S7 and S3 look and work as before, on a laptop and at 390 px.

## Tests

No behaviour changes, so no new tests. The existing ones move with their code, with the same cases:

- `lib/lesson.test.ts` is split beside the new files: `parseBold`, `youtube`, `boldTerms`, `groupVocab`, `playerSource`, `sourceDisplay`. The `isDialogue` test goes: "shows the speaker of each part of a dialogue" and "numbers the paragraphs of a reading" in `LessonDetailPage.test.tsx` catch the same mistakes.
- `test/render.tsx` imports `sessionEnded` from its new file.
- No other test changes.

## Not in this piece

- Quiz, Review and `components/BoldText.tsx`, which only the quiz uses: Clean-up 8.
- The mock: Read-through 3. Comments in files not named here: Read-through 4.
- `features/lesson-form/create.ts`: all of it is the rules of one form, in 119 lines.

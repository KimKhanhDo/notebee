# Clean-up 9, second half: lint limits and folders

**Goal:** a file or function that grows too long or too complicated fails lint, and `lesson-detail` and `quiz` are easy to find your way in. For whoever works on the code. A learner sees one difference: in dark mode the tick in the lesson boxes on S6 is dark, as in the topic boxes. Kim approved that on 30/12.

**From the docs:** [frontend.md](../docs/standards/frontend.md), "Where code goes", "Components" and "Styling"; [general.md](../docs/standards/general.md), "Code"; [roadmap](roadmap.md), Clean-up 9.

## Changes

**1. The tick.** `ReviewLessonPicker.tsx`: `text-[#fff]` becomes `text-on-blue` (white in light mode, as now).

**2. Limits in `.oxlintrc.json`**, as errors: `complexity` 15, `max-lines` 200, `max-lines-per-function` 150 (blank lines and comments count). Left out: test files for the two length limits, and `src/types.ts` and `src/mocks/handlers.ts` for the limits they break, because Screens 1 splits them. No `oxlint-disable` comments.

**3. What is over the limits today**

| File | Change |
|---|---|
| `WordForm.tsx` | The starting values and the trimmed `VocabInput` become two plain functions, `startingFields` and `toVocabInput`, in `wordFields.ts`. The form keeps one `fields` state |
| `QuizPage.tsx` | A hook `useQuizRun`, told whether the lesson is ready, holds the resumed and the started run. It gives back the run to show and its answers so far, whether it is loading or restarting, the kind, the error to show (message, retry, and the button text "Start a new quiz" for a continued run), and how to change the kind and restart, which both leave a continued run. The page only lays out |
| `ReviewChoices.tsx` | The form becomes `ReviewForm.tsx`, which gets loaded data, values and callbacks as props. `ReviewChoices` loads, and keeps the state above its loading and error returns: a failed refetch shows the error card, and the ticks must still be there after "Try again" |
| `select.ts` | `pickReviewQuestions` is cut into named steps (the bank by word, the order of the words, the group to take from). Reading the history and sorting the types move to `history.ts`, with the type `AnswerRecord`. The two pick functions and the two sizes stay exported from `select.ts`. `random` is called in the same order as before, so the same seed gives the same quiz |
| `scripts/check-mocks.mjs` | One file for each subject in `scripts/mock-checks/`: the lesson, its words, its questions, its runs and answers, and the text helpers. Each is cut into small functions, such as one for each kind of question, because `complexity` counts once the code is in functions. `check-mocks.mjs` reads the files, runs them and prints. The same messages in the same order |

**4. Folders.** A file goes in the folder of its subject, and other subfolders may import it. Files that belong to no single subject stay at the top, with the page and its tests. A test goes with its file.

| `lesson-detail/` | Files |
|---|---|
| `player/` | `AudioPlayer`, `PlayButton`, `VideoPlayer`, `audio`, `playerSource`, `useAudio` |
| `reading/` | `ReadView`, `LessonCard`, `LessonInfo`, `JumpNav`, `Section`, `Grammar`, `Tips`, `Transcript`, `Vocabulary`, `VocabText`, `SpeakButton`, `QuizNotice`, `lessonParts`, `boldTerms`, `jump`, `sourceDisplay`, `useJumpState` |
| `editing/` | `EditView`, `EditTabs`, `NotesFields`, `AddLine`, `VocabEditor`, `WordForm`, `WordRow`, `WordTable`, `DeleteWordAsk`, `DiscardAsk`, `notes`, `wordFields` |
| top | `LessonDetailPage` and its 2 tests, `Notice`, `VocabGroupHead`, `VocabTableHead`, `groupVocab`, `vocabTable`, `words` |

| `quiz/` | Files |
|---|---|
| `picking/` | `select`, `history`, `spreadOut`, `shuffle` |
| `run/` | `QuizRunView`, `QuizPanel`, `SlimBar`, `QuestionSquares`, `QuestionList`, `QuestionCard`, `QuestionHint`, `Options`, `TypedAnswer`, `AnswerResult`, `BoldText`, `marks`, `check`, `hint`, `run`, `useQuestionScroll`, `useRunAnswers` |
| `result/` | `QuizResult`, `ScoreBlock`, `StudyAgain`, `praise`, `result` |
| `review/` | `ReviewPage`, `ReviewChoices`, `ReviewForm`, `ReviewChoiceCards`, `ReviewLessonPicker`, `ReviewRunSection`, `reviewOptions`, `reviewRules` |
| top | `QuizPage` and its test, `useQuizRun`, `QuizTitle`, `KindSwitch`, `modes`, `runQuery` |

**5. The lint rule that keeps features apart** counts the `../`. Files in a subfolder need their own pattern: `../run/x` and `../modes` are allowed, `../../lessons/x` is not, `../../../components/x` is. Paths of moved files elsewhere in `.oxlintrc.json`, `routes.tsx` and `src/mocks/` follow.

**Tidy up:** the `notInQuiz` tests in `jump.test.ts` test `words.ts`, so they move to `words.test.ts` at the top of `lesson-detail/`.

**Docs (the leader):** the folder rule in `frontend.md`, "Where code goes", and the limits in "Components"; the path of `select.ts` in `frontend/CLAUDE.md`; roadmap and log.

## Done when

- `npm run lint`, `format:check`, `test`, `build`, `check-mocks` and `check-doc-links` pass.
- Each new limit is shown to fail on a file made for it, and so is an import from another feature: once from the top of a feature, once from a subfolder. These trial files are not kept.
- `check-mocks` prints the same as before on the real data, and on a copy of the data with a mistake for each subject.
- No `[#fff]` is left in the components.
- S3 (reading and editing a word), S4 (a new quiz, and one continued) and S6 open and work in the browser, S6 also in dark.

**Tests:** no new ones. The only change in behaviour is a colour, and no test looks at colours. The existing tests move with their files and change only their import paths, and the `notInQuiz` tests get their own file.

**Not in this piece:** splitting `types.ts` and the mock (Screens 1); limits on test files; the other feature folders, which have 24 files at most.

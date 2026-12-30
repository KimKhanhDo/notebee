# Read-through 1: one home for what is written twice

**Goal:** the same code is not kept in two places any more. For a learner one thing changes: a lesson that cannot be loaded shows the dashboard's error card instead of plain text with a bare browser button. Kim agreed to this on 30/12.

**From the docs:** [general.md](../docs/standards/general.md), "Code" and "Comments"; [frontend.md](../docs/standards/frontend.md), "Where code goes" and "Components"; [screens.md](../docs/screens.md), "When a page breaks" (the leader has updated both).

**Changes** (paths in `frontend/src/`):

- **The load error:** `components/LoadError.tsx`, `LoadError({ message, onRetry, look = "card" })`, with `role="alert"`, the message and "Try again". `card` is the dashboard's block as it is today (paper card, `medium` button), for `DashboardPage` and `LessonDetailPage`. `plain` has no card and the normal button with `mt-3`; `LessonsPage` puts it in a `NOTE` block, so it looks as before. The messages stay word for word.
- **Names compared without case:** export `sameName` from `lib/lessonInfo.ts` and use it in `TopicPicker` and `LessonFilters`. It also trims, which changes nothing there.
- **Escaping text for a RegExp:** `lib/escapeRegExp.ts`, `escapeRegExp(text): string`, for `lib/lesson.ts`, `mocks/notes.ts` and `mocks/generate.ts`.
- **"1 word", "2 words":** `counted(count, noun): string` in `lib/format.ts`; it adds an "s" unless the count is 1. Used in `VocabGroupHead`, `WayPanel` (instead of `wordsLabel`), `QuizNotice`, `Pager` and `ContinueCard`. `wordCount` in `lesson-detail/words.ts` goes. These stay as they are: `ProgressCard`, which hides only the noun, and the longer phrases in `NextUpCard`, `StreakCard` and `notInQuiz`.
- **A press or focus outside:** `components/useOutside.ts`, `useOutside(ref, active, onOutside)`, for `FilterGroup` and `ProgressInfo`. Only `pointerdown` and `focusin` go in the hook. Each component keeps its own keys, because they differ: the filter list closes on Escape and Enter only while the focus is inside it, the (i) card on Escape wherever the focus is.
- **Arrow keys, Home and End between tabs:** `lib/nextTab.ts`, `nextTab(key, current, count): number | undefined`, for `EditTabs` and `OtherWayCards`. It knows ArrowLeft and ArrowRight (going round at the ends), Home and End, and gives `undefined` for any other key. Up and Down work only in `OtherWayCards`, which turns them into Left and Right first.
- **Icons:** those of `lesson-form/icons.tsx` move into `components/Icon.tsx` with the same shapes, as `link`, `text`, `file`, `list` and `warning` (its `AlertIcon`). The existing `alert` has another shape and stays. `TopicPicker` uses `add` instead of its own drawing and keeps the 2.5 line with a class.
- **Table styling** of `Vocabulary`, `WordTable` and `WordRow`: a component `lesson-detail/VocabTableHead.tsx` for the `<thead>`, given its columns (label, width, hidden or not), and the classes the rows and cells have in common in `lesson-detail/vocabTable.ts`. The differences stay in the files that need them: row gaps on a phone, top or middle alignment, the line under the last row. No element gets two classes for the same property.
- **`refresh.lessonCreated`** only calls `lessonInfoSaved`: remove it.

**Tidy up:** needless comments in the files this piece touches.

**Done when:** each item above exists once, the screens behave as before, and a lesson that cannot be loaded shows the card with a working "Try again".

**Tests:**

- Failing first: `counted` in `lib/format.test.ts` (it replaces the `wordCount` test in `jump.test.ts`) and `nextTab` in `lib/nextTab.test.ts`, with Home, End, going round and an unknown key.
- Passing before and after, because nothing guards this behaviour today: the dashboard's load error with a working "Try again"; the filter list closing on a press outside and on Enter.
- "Try again" on a lesson is covered (`LessonDetailPage.test.tsx`). The new card is only a look: no test.

**Not in this piece:** Quiz and Review, which get the card in Clean-up 8. The "This lesson does not exist." message. Splitting files (Read-through 2 and 3). A bug that is there today: a press on the text of the (i) card closes it, because `main` takes the focus. It is fixed on its own, so `useOutside` keeps both `pointerdown` and `focusin` as they are.

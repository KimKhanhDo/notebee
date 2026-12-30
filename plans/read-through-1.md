# Read-through 1: one home for what is written twice

**Goal:** the same code is not kept in two places any more. For a learner one thing changes: a lesson that cannot be loaded shows the dashboard's error card instead of plain text with a bare browser button. Kim agreed to this on 30/12.

**From the docs:** [general.md](../docs/standards/general.md), "Code" and "Comments"; [frontend.md](../docs/standards/frontend.md), "Components". [screens.md](../docs/screens.md), "When a page breaks", says a page that "fails to load" gets the card with the cracked pencil. The app shows that card only when a page breaks while drawing, so the leader adds a line about data that cannot be loaded.

**Changes** (paths in `frontend/src/`):

- **The load error:** a shared component in `components/` for the message and "Try again", used by `DashboardPage` and `LessonDetailPage` as a paper card. `LessonsPage` shows it inside its sheet and keeps its look.
- **Names compared without case:** export `sameName` from `lib/lessonInfo.ts` and use it in `TopicPicker` and `LessonFilters`.
- **Escaping text for a RegExp:** one function for `lib/lesson.ts`, `mocks/notes.ts` and `mocks/generate.ts`.
- **"1 word", "2 words":** one function for `lesson-detail/words.ts`, `WayPanel`, `QuizNotice`, `Pager`, `ContinueCard` and `ProgressCard`.
- **Closing on a press or focus outside:** one hook for `FilterGroup` and `ProgressInfo`. Their keys differ: Enter closes only the filter list.
- **Arrow keys, Home and End between tabs:** one function that gives the next tab, for `EditTabs` and `OtherWayCards`. Up and Down work only in `OtherWayCards`.
- **Icons:** those of `lesson-form/icons.tsx` move into `components/Icon.tsx` with the same shapes.
- **Table styling** shared by `Vocabulary`, `WordTable` and `WordRow` in one place.
- **`refresh.lessonCreated`** only calls `lessonInfoSaved`: remove it.

**Tidy up:** needless comments in the files this piece touches.

**Done when:** each item above exists once, the screens behave as before, and a lesson that cannot be loaded shows the card with a working "Try again".

**Tests:** the existing ones keep passing. Still to check: whether a test already covers "Try again" on a lesson that cannot be loaded; if not, one is needed.

**Not in this piece:** Quiz and Review, which get the card in Clean-up 8. The "This lesson does not exist." message. Splitting files (Read-through 2 and 3).

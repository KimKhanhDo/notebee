# Clean-up 7, first half: reading a lesson

**Goal:** S3 in read mode is styled with Tailwind and cut into parts with one job each. Learners see the same app, give or take a few pixels.

**From the docs:** [frontend.md](../docs/standards/frontend.md), "Where code goes", "Components", "Styling" and "For everyone, on every device"; [frontend/CLAUDE.md](../frontend/CLAUDE.md), "Prototype and standards"; [screens.md](../docs/screens.md), S3. Where screens.md describes something the app does not do yet (such as sharing), the app stays as it is today.

## Changes, in `frontend/src/`

1. **`features/lesson-detail/`**, cut up. Texts, `id`s, element order, `aria-` attributes and focus moves stay.
   - `LessonDetailPage.tsx` keeps loading, the error page and the edit state (`LessonView`). `ReadView`, `lessonParts` and the card move out: `ReadView.tsx` (layout and the "Jump to" state), `LessonCard.tsx` (info, title, buttons, media, jump row), `QuizNotice.tsx` (quiz failed, words not in the quiz, making questions), `lessonParts.tsx`.
   - `sections.tsx` goes: `Section.tsx`, `LessonInfo.tsx`, `VideoPlayer.tsx`, `VocabText.tsx`, `Transcript.tsx`, `Vocabulary.tsx`, `SpeakButton.tsx`, `Grammar.tsx`, `Tips.tsx`.
   - `useJumpState` and `jumpTo` move from `JumpNav.tsx` to `useJumpState.ts`; `useAudio` and `AudioControl` from `AudioPlayer.tsx` to `useAudio.ts`; `PlayButton` to its own file.
   - Shared with edit mode, used there in this piece too: `Notice.tsx` (`tone`: info, error, wait; `small` under the title) and `VocabGroupHead.tsx` (a group's name and number of words).
2. **`lesson-detail.css`** splits in two:
   - `lesson-reading.css` (new) keeps only what Tailwind cannot do well, each with a comment: the parts' sticky top edges and the band behind the slim bar, the drag bar's track and thumb, the ruled paper, the scroll bars, and the spacing variables with their phone values, under a new class on the read article (`lesson-reading`). That article no longer has the class `lesson-detail`: `.lesson-detail h1 { margin: 0 }` stays for edit mode and would beat the title's Tailwind margins. Numbered lists and "+", "→" or "·" in front of a text can be classes.
   - `lesson-detail.css` keeps the rules edit mode still uses, and no others. Shared rules such as `.vocab-table`, `.vocab-word` and `.table-scroll` stay there under the same names; read mode stops using those names, so its `:not(.vocab-table--edit)` rules go.
3. **Page width**: `body:has(.lesson-detail) main` goes. The outer `article` of both modes gets `data-lesson-wide`, for which `MAIN` in `routes.tsx` gets `has-data-lesson-wide:max-w-[60rem]`. Update the comment above `MAIN`. Loading and error pages keep the normal width.
4. **`LevelTag`** takes a `className`, so read mode sets its size without `.level-tag`. The class name itself stays for S6; update the comment there.
5. **Buttons**: `.lesson-card__actions .button` and `.notice .button` become `className`.

Watch out:

- **Rules that lose today must not start to win.** `theme.css` comes after the feature's CSS in the build, so `.paper-block` beats `.lesson-card { padding: 0 }`: the card has 24px of padding today, on a phone too, around the padding of its parts. In edit mode `.paper-block` also beats the tab panel's own corner and phone padding; do not touch that. When in doubt, read the old rules with `git show origin/main:<file>` and check their order in a build.
- `.paper-block` and `:focus-visible` in `theme.css` are outside Tailwind's layers. Replace `.paper-block` by classes in read mode (`DashboardCard.tsx` shows them). A heading that is jumped to has an underline and no ring (`shadow-none!`); the drag bar shows the ring on its thumb only.
- Preflight is off: headings, paragraphs, lists, `dl`, `dd`, tables and plain buttons need their margins, padding, borders and font set. The error page has no styling today and stays so.
- Two Tailwind classes for one property on one element have no safe order: use one, or `!`. This matters for the card's 36px buttons, whose `Button` sizes set height, padding, text size, gap and icon size.
- The spacing variables of `.lesson-detail` (`--section-pad`, `--bar-h`, `--cap-top` and so on, with their phone values) are read by the sticky edges, the headings' `scroll-margin-top` and the lists' right padding. Two rules select `.play-button` and would stop working silently once `PlayButton` moves: the taller `--bar-h` for audio, and the slim bar's 7px on the left. Both must keep working, also when the audio fails and the button goes.
- The parts' edges stick only while the slim bar shows (`:has(.jump-bar--shown)`). Grammar and Study tips headings stick too, under the edge. Side by side (from 56rem) they are equally tall and have 40px at the sides; alone, 48px.
- `max-width: 39.99rem` is `max-sm:`. A `:hover` rule applies only with a mouse. The play button is 48px, 42px in the player on a phone, 38px in the slim bar.
- On a phone the vocabulary table is drawn as blocks, its head stays for screen readers, and the scroll box is 8px wider at each side.
- A mark in front of a text (`content`) stays as it is for screen readers.

## Done when

- `npm run lint`, `npm run format:check`, `npm test` and `npm run build` pass, with no test changed.
- Every class name in the two CSS files is used by a component, and no component of read mode uses a class name that has no rule anywhere (`visually-hidden`, `spinner`, `spinner--on-blue`, `highlight` and `marker` have theirs in other files). `lesson-detail.css` has no rule that only read mode needs.
- No component file in the folder is above about 200 lines, except `VocabEditor.tsx` (second half).
- The leader compares pictures of the old and the new app, light and dark, at 1280, 900, 700 and 390 px: S3 with video, audio, no transcript, a dialogue and a reading, each notice, a broken audio file, scrolled to each part with the slim bar, not the owner, not found, failed and loading; hover and focus of the buttons, links, drag bar, speaker and jumped-to heading; S3 edit mode, all three tabs. They differ by a few pixels at most. The other screens do not change.

## Tests

None new: no behaviour changes. `LessonDetailPage.test.tsx`, `LessonDetailEdit.test.tsx`, `jump.test.ts`, `audio.test.ts` and `AddLessonPage.test.tsx` find things by role and text, and must pass unchanged.

## Not in this piece

Edit mode's own styling and the cutting up of `VocabEditor`, `EditTabs`, `WordForm` and `NotesFields` (second half). The lesson info fields that S3 imports from `lesson-form/`, and the lint exception for it: the second half moves them. Any change to the look, the texts or how the screen works.

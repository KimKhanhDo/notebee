# Screens 8: clear messages when a limit is reached or a key stops working

**Goal:** a learner who cannot add a lesson or get new questions reads why and what to do: the 10 times a day are used, the monthly budget is used up, or the own AI key stopped working. What was typed on S2 survives a visit to S8.

**From the docs:** [screens.md](../docs/screens.md): S2 "Free lessons", "When the own AI key stops working", "Going to Settings and back", S2-AC17, AC20 to AC22; S3 "Questions after an edit" (the table of reasons) and S3-AC23; S8 "AI key" and S8-AC7; "Look and feel", red pen. [openapi.yaml](../docs/openapi.yaml): `SavedAiKey.works`, `monthlyBudgetUsedUp`. The exact words are there. Look: `.impeccable/mocks/limits/` (`mock.css`, `build.py`), approved by Kim.

## Changes (in `frontend/src/`)

**Contract and mock**
- `types/ai.ts`: `SavedAiKey.works: boolean`.
- `mocks/handlers/ai.ts`: a saved key has `works: true`. `mocks/limits.ts`, `aiRefusal`: a call with a saved key sets its `works` to false when `aiKeyStopped`, to true otherwise; in a small function of its own, because `aiRefusal` only answers. `mocks/README.md` says so.
- `api/queries.ts`: `isKeyRefused(error)` (code `AI_KEY_NOT_WORKING`), beside `isSignedOut`; `AiKeyForm` uses it too.

**S2** (`features/lesson-form/`)
- `create.ts`: `noFreeLessonLeft` becomes `freeLessonsStopped(usage): "BUDGET" | "TODAY" | undefined`. Undefined with an own key or unknown usage; the budget comes before the daily limit, because "come back tomorrow" would be untrue.
- `FormNotes`: the budget note, with the same `KeyNote`. `CreateBar`: "No free lessons until next month" instead of every other line.
- `failure.ts`: `MONTHLY_BUDGET_USED_UP` is treated like `NO_FREE_LESSONS_LEFT` (the usage is loaded again, the blue note appears, no red note). `AI_KEY_NOT_WORKING` gives the red note of the docs, with a "Check my key" link to S8 in `FailureNote`.
- `KeyNote`: smaller title and text, wider gap before the button, for all its notes.
- New hook `useLessonDraft`: holds `info` and `transcript`, and `keep(refused)`, called when a link of the form to S8 is pressed ("Add my key" in all notes, "Use my own key", "Check my key"). The kept draft is the info, the transcript with its PDF, and what the server called too long, so that note is still there too. It lives in memory in the query cache under `queryKeys.lessonDraft`, with `gcTime: Infinity` set in `createQueryClient`: `refresh.signedIn` and `signedOut` already clear it, so the next person never sees it. S2 starts from it, however the learner comes back, and removes it in an effect, so StrictMode keeps it and a later visit starts empty. Making the lesson and the form's "Cancel" remove it too, for a link that was opened in a new tab. The red failure note is not kept.

**S3** (`features/lesson-detail/`)
- New `reading/refusal.ts`: `refusalOf(error, usage)`, a plain function that gives `"KEY" | "BUDGET" | "LIMIT" | undefined` for the line of words not in the quiz. `KEY` only from the error of the last call: a key with `works: false` keeps "Try again", the only way for it to work again. `BUDGET` and `LIMIT` from the error or from the usage (`monthlyBudgetUsedUp`, `remakesLeft` 0), so they show as soon as S3 opens; the budget first, and neither with an own key. Undefined keeps today's text and "Try again".
- `QuizNotice`: uses it, with the words and the button for each reason. The usage is read only where one of these lines shows. The first-quiz line goes to its own component, which says the key reason when the last call was refused for it, or, with no error, when `useAiUsage` says `works: false` (the quiz made right after "Create lesson" fails without an error on S3). Otherwise it reads as today.
- `Notice`: takes its icon and its button as props; the icon is level with the first line of text. On a phone the button has its own row, full width, 44 px tall. `EditView` uses `Notice` too and gets the same icon position.
- `LessonDetailPage`: after `generateQuiz`, whether it worked or not, `refresh.aiUsed`, so S8 does not show an old `works`.

**S8** (`features/settings/`): `SavedKey` gets the whole `SavedAiKey`; with `works: false`, the red "Does not work" tag with an alert icon, and the help text with a link to console.anthropic.com. That link becomes one component, shared with `AiKeyForm`.

**Shared:** `Button` variant `onRed`, for a button inside a red message: paper ground, red words, pale red edge.

**Tidy up:** `AddLessonPage` is close to the lint limit for a function; `useLessonDraft` takes its state out.

## Done when

1. S2, budget used up, no own key: the note with "Add my key" to `/settings`, "Create lesson" disabled, "No free lessons until next month", and no count of free lessons, even when today's 2 are used too (S2-AC21). With an own key none of it shows.
2. S2, the budget runs out after the form loaded: "Create lesson" leads to the same note, with no red note, and the form keeps everything.
3. S2, the own key is refused: the red note in the docs' words with "Check my key" to `/settings`; the form keeps everything and no lesson is made (S2-AC20).
4. S2: link, level, lesson info, text, words and a chosen PDF are still there after one of those links and coming back, by Back or by opening `/lessons/new` (S2-AC22). Leaving through "Cancel" after that, the next visit is empty. After signing in as somebody else it is empty.
5. S2: a link the server called too long still shows its note after S8 and back without a key.
6. S3: each of the 3 reasons gives its line and button, which opens `/settings`, and there is no "Try again" (S3-AC23): after a refused call, and for the limit and the budget also when S3 opens with words waiting. With an own key with `works: false`, S3 opens with "Try again". Another error still offers "Try again".
7. S3, first quiz: a refused key gives the docs' line with "Check my key", both after "Create quiz" and when S3 opens on a `FAILED` lesson whose owner has a key with `works: false`.
8. S8: `works: false` shows "Does not work" and the help text, and not "Works" (S8-AC7). After "Create quiz" was refused on S3, S8 shows it.
9. Mock: a refused call sets `works` to false, and a later call that works sets it to true.
10. Checked in Chrome against the mock-up, 1280 and 390 px, light and dark. The budget and the stopped key are turned on in a temporary copy of the app, not in the repository.

## Tests

- `create.test.ts`: the cases of `freeLessonsStopped`. `refusal.test.ts`: the cases of `refusalOf`; the S3 screen tests then need one example of each line.
- `AddLessonPage.test.tsx`: 1 to 5. `LessonDetailEdit.test.tsx` or `LessonDetailPage.test.tsx`: 6 and 7. `SettingsPage.test.tsx`: 8. `limits.test.ts`: 9.
- `test/render.tsx`: `renderRoutes` takes the mock's `HandlerOptions` (`budgetUsedUp`, `aiKeyStopped`).
- To change: saved keys in tests get `works: true`; "does not call a link unreadable when it is refused for another reason" uses `AI_KEY_NOT_WORKING` and its old text, and needs another code, such as `AI_FAILED`.

## Not in this piece

Keeping the form after leaving S2 another way or after a reload. Counting the 10 times on screen. The real server (Backend, AI 6, AI 7).

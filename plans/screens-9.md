# Screens 9 (reduced)

**Goal:** a learner sees a clear message after too many tries, cannot type a text longer than its limit, and can make a 10 times longer lesson with an own AI key. An owner with more than 50 words to make questions for gets them 50 at a time.

Kim agreed this scope on 2/1/2027. The rules that only the server carries out move to the backend pieces (see "Not in this piece").

## From the docs

- [screens.md](../docs/screens.md): S2 "Too many tries" and "Very long lessons", S2-AC18, AC23, AC24; S3 "Leaving edit mode", the `FAILED` row, S3-AC10, AC23, AC34.
- [api-contract.md](../docs/api-contract.md): "Adding a lesson", the limits for free AI work, "How long a text can be".
- [openapi.yaml](../docs/openapi.yaml): `NO_TRIES_LEFT`, `createLesson`, `generateQuiz`, the `maxLength` of each field.

Agreed with Kim in this session: a box stops taking characters at its limit, as Description does now. A word or phrase over 100 characters in the word list shows a red line under the box: "Each word or phrase can be 100 characters at most." No new mock-up: every note uses a look that exists.

## Changes

**Limits** (`constants/limits.ts`): one value for each text in the contract's table, `MAX_GRAMMAR_POINTS` and `MAX_TIPS` (50), `TRIES_PER_DAY` (10), `WORDS_PER_CALL` (50), and the text and word list limits with an own key (500,000 and 500).

**Boxes that stop at their limit** (`maxLength`): title, series, new topic, source, media link (`Field`, `LessonInfoFields`, `TopicPicker`); link on S2; the fields of `WordForm`; summary and grammar in `NotesFields`; the typed answer in a quiz; the AI key (500).

**Word list** (`maxLength` cannot help): `longWord(words: string): string | undefined` in `create.ts` returns the first entry of `wordList` over 100 characters. Only while Word list is the chosen way, the red line shows under the box (`FieldError`, tied to the box with `aria-invalid` and `aria-describedby`) as soon as it is typed, and "Create lesson" cannot be pressed: the line beside it says "Shorten the list first.", as for a list with too many words. A long word left in that tab does not stop a link.

**Grammar and study tips:** "Add grammar point" cannot be pressed at 50 points. Study tips, one per line, get nothing new on screen: a tip over 500 characters or a 51st tip is refused by the server, and edit mode shows that with the note it has now ("Could not save the lesson: ...").

**S2, own key:**
- `tooLong(transcript, usage, refused)` keeps its arguments and its return values, and uses the limits that belong to the usage: free, or own key.
- `Refused` becomes `{ content: string | File; ownKey: boolean }`, where `ownKey` says whether the usage showed an own key when the request was sent (false while it is unknown). A refusal counts while the content is the same, unless there is a key now and there was none then. So adding a key clears it; removing a key, or a usage that is not known, does not. When it is cleared wrongly, the next "Create lesson" refuses again.
- `TooLongNote` gets `ownKey` (false while the usage is unknown) and then shows the two own-key texts from screens.md with no "Add my key"; a page or PDF uses the text one. A PDF file over 10 MB keeps its note. `CreateBar` and `waysInstead` stay as they are. The count under the box shows the limit that applies.
- The mock refuses a link or file name with `too-long-for-a-key` in it for a learner with a key too. `too-long` alone stays for free lessons only. Both are in `mocks/README.md`.

**S2, tries:** `failureOf` recognises `NO_TRIES_LEFT`. `FormNotes` shows a `KeyNote`, title "You have tried too many times today", text "Come back tomorrow, or add your own AI key.", instead of the red note. It goes at the next try, and when the usage shows an own key. "Create lesson" stays pressable: the usage does not say how many tries are left.

**S3:**
- `firstQuizRefusal(error, usage): "KEY" | "TRIES" | undefined` in `refusal.ts` replaces `firstQuizKeyRefused`. `KEY` follows the same rules as now. `TRIES` is for `NO_TRIES_LEFT` with no own key in the usage; while the usage is unknown, the error alone decides.
- `LessonCard`, which draws both parts, works it out once and passes it to `QuizNotice` and `LessonButtons`. For `TRIES` the line reads "Quiz failed: could not create the quiz. You have tried too many times today. Come back tomorrow, or add your own AI key." with "Add my key", and there is no "Create quiz" button.
- `otherErrorIn` leaves `NO_TRIES_LEFT` out, so that it is not repeated once there is a key. `LessonDetailPage` waits for the usage after it, as after the other refusals.
- After a call that leaves words over, the existing line "N words are not in the quiz yet." with "Try again" shows by itself. While a call runs without an own key, "Making new questions for N words..." counts 50 at most.

**Types and mock:** `NO_TRIES_LEFT` (429) in `errorCodes.ts` and `answers.ts`. In `mocks/limits.ts`, `AiUse` gets the kinds `LESSON_TRY` and `CREATE_QUIZ` (on a `FAILED` lesson), each 10 a day, never recorded or checked with an own key. A lesson that succeeds records `LESSON_TRY` and `LESSON`. A try counts once the AI would start, so also when cancelled, but not for a page or PDF that cannot be read or a request refused for its size. For that, `POST /api/lessons` reads, checks and refuses first, records the try, waits `notesDelayMs`, looks for a cancel, and only then saves the lesson and records `LESSON`. "Create quiz" counts whether it succeeds or fails; the first attempt after the notes does not. `makeQuestions` makes questions for the first 50 words that need them, in word list order, unless there is an own key. The mock refuses each too long text or list with `INVALID_REQUEST`, and applies the own-key limits with `TEXT_TOO_LONG` and `TOO_MANY_WORDS`.

## Tidy up

`FormNotes` and `LessonButtons` keep their shape. Nothing in these files breaks the standards today; watch `LessonInfoFields` and `AddLessonPage` against the lint limits, and split rather than raise them.

## Done when

1. No one-text box on S2, S3's edit mode, the quiz or S8 takes more characters than the contract allows. The transcript, word list and study tips boxes do, and say so.
2. A word over 100 characters in the word list shows the red line and stops "Create lesson"; shortening it clears both.
3. A study tip over 500 characters, or a 51st tip, is not saved, and edit mode says why and stays open.
4. With an own key, 50,001 characters or 51 words are fine, and 500,001 or 501 show the own-key note without "Add my key".
5. The 11th try of a day shows the note and keeps the form; cancelled lessons count, unreadable pages do not.
6. The 11th "Create quiz" of a day on failed lessons shows the line with "Add my key" and no "Create quiz".
7. With 60 words to make questions for and no own key, one call leaves 10, named by the line with "Try again", which makes them.

## Tests

New, each for a mistake nothing else catches:
- Mock (`limits.test.ts`): tries counted for cancelled lessons and not for unreadable pages; the 11th refused; "Create quiz" counted apart, on success and failure; 50 words in one call and all with an own key; the own-key size limits; one too long text refused in a lesson, a change and a word.
- Rules: `tooLong` with a key and with a refusal from before the key; `longWord`; `firstQuizRefusal`.
- Screens: S2 tries note with "Add my key" and everything kept (S2-AC23); S2 long word in the list; S3 tries line (S3-AC34); S3 words left over and "Try again" (S3-AC10); one test each for S2 and S3 that boxes stop at their limits (S2-AC24).

Changed: `tooLong.test.ts` and `limits.test.ts` say an own key has no length limit, which is no longer true. Every `tooLong` test with a refusal gets the new shape. `limits.test.ts` "Create quiz on a failed lesson is neither counted nor stopped" becomes: not one of the 10 for new questions, but counted on its own. The `firstQuizKeyRefused` tests move to `firstQuizRefusal`. None become unnecessary. No new check on GitHub.

## Not in this piece

- For the backend (added to Backend 2 to 5 in the roadmap): a deleted word still counts as learned, an open run can be finished after an edit or delete, an answer sent twice counts once, questions being made for a word that changes are thrown away, a quiz that takes over 3 minutes fails, links only with `http` or `https`, 30 days signed in. The frontend needs no change for them.
- Showing how many tries are left.

## Docs step

`screens.md`: on S2 the word list's red line; in S2-AC24 that a box stops at its limit. `api-contract.md`: which of the 2/1/2027 changes the mock does not follow yet. Roadmap: this piece, and the moved rules in Backend 2 to 5. Log.

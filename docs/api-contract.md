# API contract

The frontend (what runs in the browser) and the backend (the server) are built separately. This page and [openapi.yaml](openapi.yaml) are what they agree on: what the frontend can ask for, what comes back, and who is allowed to see and change what. Because both sides follow the same agreement, the screens can be built and tested on a mock before the server exists ([ADR 0004](adr/0004-contract-first-build-order.md)).

| File | What it holds |
|---|---|
| [openapi.yaml](openapi.yaml) | The exact list: every request, every field, every error. **When the two files disagree, this one is right.** Editors and tools such as Swagger Editor can show it as a web page |
| This page | The rules and the reasons that a list of fields cannot show |

Words such as "quiz run", "stale" and "share link" are explained in the [glossary](glossary.md).

## 1. An example

Kim pastes a link on the Add lesson page, picks "Medium" and presses "Create lesson". The frontend sends:

```
POST /api/lessons?timeZone=Australia/Sydney

{
  "transcriptSource": "LINK",
  "link": "https://www.bbc.co.uk/learningenglish/...",
  "level": "MEDIUM",
  "topicNames": []
}
```

The backend reads the page, has the AI write the notes, saves the lesson and answers `201` with the whole lesson. Its `status` is `GENERATING_QUIZ`, because the questions are still being made. The frontend opens the lesson page and asks `GET /api/lessons/{lessonId}` again every few seconds until the status is `READY`.

If the page cannot be read, the answer is `422` instead, and no lesson is made:

```
{
  "code": "PAGE_NOT_READABLE",
  "message": "Could not read this page. Paste the transcript or upload a PDF instead."
}
```

## 2. All requests

| Request | What it does | Who |
|---|---|---|
| **Account** | | |
| `POST /api/auth/sign-in` | Sign in with Google; the first time, make the account | Anyone |
| `POST /api/auth/sign-out` | Sign out | Anyone |
| `GET /api/me` | Who is signed in | Learner |
| **Paying for the AI** | | |
| `GET /api/ai-usage` | Free lessons and new questions left today, and the own AI key | Learner |
| `PUT /api/ai-key` | Test an own AI key and save it when it works | Learner |
| `DELETE /api/ai-key` | Remove it | Learner |
| **Lessons** | | |
| `GET /api/lessons` | The lesson list, with search, filters and pages | Learner |
| `POST /api/lessons` | Add a lesson | Learner |
| `GET /api/lessons/{lessonId}` | One lesson | Owner, friend |
| `PATCH /api/lessons/{lessonId}` | Change its info or notes | Owner |
| `DELETE /api/lessons/{lessonId}` | Delete the lesson for good | Owner |
| `POST /api/lessons/{lessonId}/vocab` | Add a word | Owner |
| `PATCH /api/vocab/{vocabId}` | Edit a word | Owner |
| `DELETE /api/vocab/{vocabId}` | Delete a word | Owner |
| `GET /api/topics`, `GET /api/series` | Names for the filters and the form | Learner |
| **Sharing** | | |
| `PUT /api/lessons/{lessonId}/share` | Turn sharing on, get the link | Owner |
| `DELETE /api/lessons/{lessonId}/share` | Turn sharing off | Owner |
| `POST /api/shared-lessons` | Open a share link | Learner |
| **Quizzes and reviews** | | |
| `POST /api/lessons/{lessonId}/quiz/generate` | Make questions for words that have no fresh ones | Owner |
| `POST /api/lessons/{lessonId}/quiz` | Start a quiz run | Owner, friend |
| `GET /api/quiz-sessions/{sessionId}` | Go on with an unfinished run | Whoever started it |
| `POST /api/attempts` | Save one answer | Whoever started the run |
| `GET /api/review/word-counts` | How many words each review choice holds | Learner |
| `POST /api/review` | Start a review | Learner |
| **Progress** | | |
| `GET /api/dashboard` | The numbers on the dashboard | Learner |

## 3. Who sees and changes what

**The server decides who is asking.** Signing in gives the browser a session cookie, which it sends with every request. The frontend never says "I am Kim" and never sends a user id, so nobody can pretend to be someone else.

**Lessons** ([ADR 0007](adr/0007-private-lessons-shared-by-link.md)):
- The **owner** sees and changes their lessons.
- A **friend** sees a lesson after opening its share link, for as long as sharing is on. They cannot change it.
- **Everyone else** gets "not found", the same answer as for a lesson that does not exist, so nobody can find out which lessons exist.

The server checks this on every request. Hiding a button in the frontend is not protection.

**Results are private.** Quiz runs, answers, scores, the mistake list and the dashboard come only from the learner's own answers. No request returns anyone else's, not even to the owner of a shared lesson.

**What a friend learns about the owner** is their first name (`sharedBy`), nothing else. Only when their Google account has no given name is it the full name, because there is nothing shorter to show. An email address is sent only to the person it belongs to.

For the backend, these rules are tests: a second learner cannot see a private lesson, cannot change a shared one, and never sees the owner's answers or scores.

## 4. The rules, by subject

### Signing in

The browser opens Google's sign-in window and gets a one-time code. The frontend sends the code to the backend, which checks it with Google, makes the account the first time, and sets the session cookie. The cookie is `HttpOnly`: code running on the page cannot read it. It lasts until 30 days after the learner last used the app, so someone who studies regularly stays signed in.

The first name comes from Google's own "given name" field. Taking the first word of the full name would greet "Do Kim Khanh" as "Do". An account without a given name uses its full name.

Both names are taken from Google at the first sign-in only. Notebee keeps them from then on, so that a name changed in the app later is never overwritten. The email address follows the Google account at every sign-in.

The server keeps no password and no token from Google: only the account's id, the names and the email address. Of the session it keeps a hash, so reading the database is not enough to sign in as someone.

### Adding a lesson

- **From a link**, only the level is required. Whatever the owner left empty (title, description, series, source, media link) is filled in from the page. Whatever they typed is kept as typed. When no topic is sent, the ones that fit are picked from the owner's existing topics; new ones are never made up.
- **The lesson keeps its link** (`link`), apart from the source. The owner can change or clear the source, but not the link, so a lesson made from a link always leads back to the original page. For example, with the source "BBC Learning English", that name is shown and opens the episode's own page.
- **From a transcript, a PDF or a word list**, the title is required too. A PDF is sent as a form with two parts: `data` (the JSON above) and `file`.
- **Size limits** keep one lesson from using up the AI budget. Without an own AI key, a lesson can have 50,000 characters of text (`TEXT_TOO_LONG`), whether pasted or read from the link or the PDF, or 50 words in a word list (`TOO_MANY_WORDS`). With an own key the limits are 500,000 characters and 500 words, so that one lesson cannot overload the server. The backend checks this before it calls the AI, so no free lesson and no try is used. A PDF file can be 10 MB at most, for everyone (`FILE_TOO_LARGE`).
- **Links** (the lesson's and the media's) start with `http` or `https`. Anything else is refused.
- **Topics** are sent as names. The backend uses the owner's topic with that name, whatever the capitals, or makes a new one. Two owners can each have a topic called "Health".

What happens to the lesson's `status`:

| Step | Status |
|---|---|
| The notes fail, or the owner presses "Cancel" while they are made | No lesson is made |
| The notes are saved, the questions are being made | `GENERATING_QUIZ` |
| The questions are saved | `READY`, for good |
| The questions fail | `FAILED`; the notes are kept, and "Create quiz" tries again |

**A quiz never stays "being made" for good.** When the questions are not ready after 3 minutes, the lesson becomes `FAILED`, and questions that arrive later are thrown away. When the server restarts, the lessons it was working on become `FAILED` straight away. The 3 minutes are a guess until real lessons are timed (roadmap, after AI 2).

"Cancel" closes the request. The backend checks that the browser is still connected right before it saves. A cancel that arrives after that is too late, and the lesson stays.

### Free lessons and own AI keys

A learner without their own key can make 2 lessons a day, and new questions after edits 10 times a day ([ADR 0009](adr/0009-free-lessons-and-own-ai-key.md)). "A day" follows the learner's own clock, like the streak, which is why these requests carry a `timeZone`.

| What happens | Does it count? |
|---|---|
| A lesson is made | Yes, 1 free lesson |
| The notes fail, or the owner cancels in time | No |
| New questions after edits | Yes, 1 of the 10 |
| New questions after edits, but the AI fails | No |
| "Create quiz" on a `FAILED` lesson | No, it finishes a lesson already counted. It has its own limit, see below |
| A lesson is deleted | It still counts, the free lesson is not given back |

- **Tries:** a lesson that fails or is cancelled uses up no free lesson, but the AI may already have cost money. So a learner without their own key can have the AI start on 10 lessons a day at most, whether they succeed, fail or are cancelled (`NO_TRIES_LEFT`). A page or PDF that cannot be read does not count, because the AI has not started. For example, a learner who cancels once and then makes a lesson has used 1 free lesson and 2 tries.
- **"Create quiz" on a `FAILED` lesson** works 10 times a day at most without an own key, over all the learner's lessons together, whether the quiz succeeds or fails (`NO_TRIES_LEFT`). These 10 are counted apart from the 10 lessons above. The app's own first attempt, straight after the notes, is not one of them.
- **Words in one call:** without an own key, one call makes questions for 50 words at most. The others stay "not in the quiz yet" until the next call.

- **The app's monthly budget** is checked before a lesson or new questions are started. A lesson already under way is finished, and so "Create quiz" on a `FAILED` lesson still works.
- **With an own key** there are no daily limits, a lesson can be 10 times as long (see "Adding a lesson"), and the key pays for every AI call on that learner's lessons. If the key stops working, the request answers `AI_KEY_NOT_WORKING`. The app does not quietly fall back to its own money. The backend remembers the refusal, so that S8 can show it (`works` in `SavedAiKey`), until a call with the key works again.
- **The full key** goes to the backend once and never comes back. Only its start and end are shown.

### Editing

- Editing a word marks its questions `stale`, and quizzes leave them out. A new word has no questions yet. `staleVocabIds` lists both kinds, so the frontend can say "2 words are not in the quiz yet."
- `POST .../quiz/generate` then makes questions for exactly those words. The lesson stays `READY` the whole time.
- Changing the lesson info, summary, grammar or tips never touches the questions.
- While the first questions are being made (`GENERATING_QUIZ`), changes are refused with `QUIZ_BEING_MADE`, so that no question is made for a word that has just changed.
- On a `READY` lesson a word can change while its new questions are being made. Those questions are thrown away, and the word stays in `staleVocabIds`.
- When a lesson's details are changed, only the fields sent change. An empty string clears an optional text, and `"media": null` removes the media.

**How long a text can be.** Longer is refused with `INVALID_REQUEST`. The limits are far above normal use. They stop someone from pasting a whole book as one "word" that the app then pays the AI for.

| Text | Characters at most |
|---|---|
| Word or phrase, also in a word list | 100 |
| Meaning, each example, each field of a grammar point, each study tip | 500 |
| Title | 200 |
| Description | 150 |
| Topic, series | 50 |
| Name of a word group | 100 |
| Summary | 5,000 |
| Source, link, media link | 2,000 |
| A typed answer | 500 |

A lesson has at most 50 grammar points and 50 study tips.

### Sharing

- **On:** `PUT .../share` makes a secret, random token. The frontend builds the link from it: the app's address, then `/shared/`, then the token.
- **Opening:** the friend's browser sends the token to `POST /api/shared-lessons`. The backend remembers that this learner opened the lesson and answers with the lesson's id.
- **Off:** the token is thrown away. The owner's friends get `NO_LONGER_SHARED` from then on, which S3 shows as "This link no longer works". Turning sharing on again makes a new token, and each friend has to open the new link.
- A lesson can be shared before its quiz is ready. Friends can read the notes in the meantime.

What a friend keeps when sharing is turned off follows one rule: what already happened stays; what invites them to study the lesson again goes ([screens.md](screens.md), "Sharing"). For the backend this means:

| Counts only lessons the learner can still see | Counts every lesson they ever studied |
|---|---|
| Lesson list, topics, series | Streak |
| Mistake list, review choices | Answers in the last 7 days, all answers |
| "Continue" | Studied lessons, learned words |

A run that is already open can still be finished: its answers are saved even if sharing is turned off halfway, so a friend does not lose a quiz or a review they are in the middle of. A new run cannot be started.

### Deleting a lesson

- Deleting cannot be undone. The lesson disappears for the owner and every friend, and its share link stops working. A friend who opens it gets `NO_LONGER_SHARED`; the owner gets `NOT_FOUND`.
- What everyone keeps is the same as when sharing is turned off (the table above), for the owner too. The backend therefore keeps the answers, and enough about the lesson and its words to go on counting them.
- As with sharing, a run that is already open can still be finished.
- While the first questions are being made, deleting is refused with `QUIZ_BEING_MADE`, like any other change.

### Quizzes and answers

- Starting a quiz picks the questions ([screens.md](screens.md), "How questions are picked") and saves the run with them, in order. That is how "Continue" can open the same run later.
- An answer is saved with the word and the question type, copied from the question by the server. A learner's history therefore follows the **word**: it survives when the word is edited and its questions are made again.
- **One answer for each question in a run.** When the same answer arrives twice, for example because the connection dropped and the learner sent it again, the first one counts and is sent back. Otherwise one right answer could count as two and take a word off the mistake list too early.
- **A run that is open stays open.** When the owner edits or deletes a word while a friend has a quiz on screen, the friend can still answer every question, and the answers are saved. The backend therefore keeps the old questions. Only going on with the run later ("Continue") answers `RUN_CHANGED`.
- **A deleted word** follows the rule of a deleted lesson: it leaves the quizzes, the mistake list and the reviews, but its answers still count for the streak, the chart and learned words.
- **The last score** is the share of right answers among the questions answered so far, not among all questions of the run.
- The frontend decides whether an answer is right, because it must mark it at once. A learner could cheat this way, but only with their own score.

### Reviews

Only words a review can really ask about are counted: from `READY` lessons the learner can see, with at least one question that is not stale.

| Choice | Words |
|---|---|
| `MY_MISTAKES` | On the learner's mistake list |
| `EVERYTHING_STUDIED` | Answered at least once |
| `THIS_WEEK` | Every word of the lessons with an answer in the last 7 days (7 times 24 hours, so no `timeZone` is needed) |
| `PICKED_LESSONS` | Every word of the ticked lessons. One the learner can no longer see is left out |

A review belongs to no lesson. Its answers count for the words, but never change a lesson's last score or make a lesson studied.

### Progress

What each number means is in the [glossary](glossary.md), "Progress". Days follow the `timeZone` in the request. `continueLesson` is the lesson whose latest quiz run is unfinished; with several, the one answered most recently.

## 5. Errors

Every error has the same shape: a `code` for the frontend to act on, and a `message` in plain English that can be shown to the learner. The frontend decides by the `code`, never by the text of the message.

| Status | Meaning | Codes |
|---|---|---|
| 400 | The request is wrong | `INVALID_REQUEST`, `NO_QUESTIONS` |
| 401 | Not signed in | `NOT_SIGNED_IN`, `GOOGLE_SIGN_IN_FAILED` |
| 403 | You can see it, but only the owner can do this | `NOT_OWNER` |
| 404 | It does not exist, or it is not yours to know about | `NOT_FOUND` |
| 409 | Not possible right now | `QUIZ_BEING_MADE`, `RUN_CHANGED` |
| 410 | It was shared, and no longer is | `NO_LONGER_SHARED` |
| 413 | The lesson is too big | `FILE_TOO_LARGE`, `TEXT_TOO_LONG`, `TOO_MANY_WORDS` |
| 422 | The request is fine, but what it points to does not work | `PAGE_NOT_READABLE`, `PDF_NOT_READABLE`, `AI_KEY_NOT_WORKING` |
| 429 | A limit is reached | `NO_FREE_LESSONS_LEFT`, `NO_TRIES_LEFT`, `NO_REMAKES_LEFT`, `MONTHLY_BUDGET_USED_UP` |
| 500 | Something broke on the server | `SERVER_ERROR` |
| 503 | The AI did not answer, or its answer could not be used | `AI_FAILED` |

## 6. Names

- Field names do not mention Vietnamese (`meaning`, `NATIVE_TO_EN_CHOICE`), so another native language needs no change. English is the only language learned, so `EN` stays.
- A field with no value is left out of the answer, not sent as `null`.
- Times are ISO 8601, for example `2026-12-28T09:30:00Z`.

## 7. Changing the contract

The contract changes only with Kim's approval. Change `openapi.yaml` first, then this page if a rule changed, and add a line below.

The mock (`frontend/src/mocks`) and the types (`frontend/src/types/`) follow this contract, except for some rules of 2/1/2027 that only the server needs to carry out. The server already ends a session after 30 days without use. The others come with the backend ([roadmap](../plans/roadmap.md), Backend 3 to 5): links only with `http` or `https`, 3 minutes for making a quiz, questions thrown away when their word changes, one answer for each question in a run, open runs after an edit, and deleted words in "Learned words".

| Date | Change |
|---|---|
| 28/12/2026 | First version of this contract, for the new plan |
| 28/12/2026 | `link` added to a lesson, so the original page is never lost |
| 1/1/2027 | `works` added to a saved AI key, so Settings can say when it has stopped working |
| 2/1/2027 | Rules for rare cases, after checking the contract against every screen: length limits, 10 tries a day for a lesson and 10 for "Create quiz" (`NO_TRIES_LEFT`), 50 words in one call, one answer for each question in a run, open runs after an edit, deleted words in "Learned words", 3 minutes for making a quiz, 30 days signed in |
| 2/1/2027 | Names come from Google at the first sign-in only. The one-time code has 1 to 256 characters, the most Google says it uses |
| 2/1/2027 | The lesson list can be asked for one page at a time (`page`, `pageSize`), and its answer holds `lessons` and `total` |

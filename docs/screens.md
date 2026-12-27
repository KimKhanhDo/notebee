# Screens

Every screen of the first version: its user stories, what the person sees and can do, and its acceptance criteria. Then the quiz rules and the build order of the frontend phases. Read [product.md](product.md) first. The words used here are defined in [glossary.md](glossary.md); the endpoints and data are in [api-contract.md](api-contract.md).

The app draws every screen, the quiz included. The AI only supplies content as JSON ([ADR 0001](adr/0001-ai-makes-content-only.md)).

Parts marked **(P3)** are agreed but not built yet.

## 1. Screens at a glance

| Screen | What it is for | Who |
|---|---|---|
| S7 - Sign in **(P3)** | Sign in with Google | Everyone |
| S5 - Dashboard **(P3)** | Home page: progress, what to do next | Learner |
| S1 - Lessons | Lesson list, search and filters | Learner |
| S2 - Add lesson | A lesson's link and level (or a transcript, a PDF or a word list) | Lesson owner |
| S3 - Lesson detail | Notes, transcript, media; editing for the owner | Learner; editing for the lesson owner |
| S4 - Quiz | A quiz run on one lesson, ending on its score | Learner |
| S6 - Review **(P3)** | A 30-question quiz run across lessons | Learner |

Screens are numbered in the order they were added. A person meets them in this order: sign in, dashboard, lesson list, a lesson, its quiz; Review is reached from the dashboard and the sidebar. Every screen works on desktop and on mobile.

The personas are the two roles in [product.md](product.md), "Users": the **learner** (everyone) and the **lesson owner** (only Kim for now).

**Sidebar (P3):** every screen but S7 has a sidebar with Dashboard (S5), Lessons (S1), Review (S6), Add lesson (S2, only for people who may add lessons) and Sign out.
- On a wide screen it is a column on the left: at the top the person's initial and their name, then the items, each with an icon and its label, and Sign out at the bottom.
- On a phone it becomes a bar fixed at the bottom of the screen with every item, Sign out last, each with its icon above its label. There Sign out sits beside the other items, so it asks first: a card just above the bar, as wide as the page's content, reads "Sign out?" and "You can sign in again with Google at any time." with "Cancel" and "Sign out". Cancel, Escape or a tap outside the card closes it. On a wide screen Sign out signs out straight away.
- Light or dark (agreed on 26/12): three choices, "Light", "Dark" and "Same as device", the last one the default. The choice is kept on that device and takes effect straight away, on every screen, S7 included.
  - On a wide screen a row of three small buttons, a sun, a moon and a screen, sits just above Sign out; the current choice is a paper button on the pale blue row, like "Kind of questions". Each button names its choice when the pointer rests on it.
  - On a phone the bottom bar is full, so a round button with the current choice's icon sits beside the S5 greeting, on S5 only. It opens a card just above the bar, like "Sign out?", headed "Theme" with the three choices in words, the current one ticked. Choosing one closes the card; so do Escape and a tap outside it.

**When a page breaks (P3):** a card takes the page's place, in the middle of it, with the sidebar still beside it (or in the middle of the whole screen when the whole app breaks). Everything in it is centred: a cracked pencil (the pencil of the S3 "Discard your changes?" box, with a jagged crack across it), "Something went wrong on this page", "Try again, or go back to the dashboard." and the buttons "Try again" and "Go to dashboard", as small as the Discard box's on a wide screen. The card has a soft red edge, because it is an error message.

## 2. Screens

### S7 - Sign in (P3)

**S7-1:** As a learner, I want to sign in with my Google account, so that only invited people can use the app and my progress is mine.

**The person sees** the app name and a "Sign in with Google" button. Every other screen opens S7 first when nobody is signed in.

**Layout:** a split screen. One half is an illustration panel, the other holds the app name and "Sign in with Google". On a phone the illustration is on top and the sign-in part below it.
- The illustration panel is ruled blue paper with the red margin line: an open book, a pencil and a bee (Fluent Emoji 3D). The bee drifts slowly up and down; it stays still for people who turn off motion.
- The sign-in part: the app name, "Your English notes, quizzes and reviews in one notebook.", a white "Sign in with Google" button and "Invite only." under it.
- While the app checks whether someone is signed in, and while signing in, the button shows a slow spinning ring and "Signing in..." and cannot be clicked.
- The invite-only message sits in a soft red note with a lock, in place of "Invite only."

**Acceptance criteria:**

| # | Story | Criterion |
| --- | --- | --- |
| S7-AC1 | S7-1 | A person who is not signed in sees S7, whatever page they opened. After signing in they land on the page they opened, or S5 when they opened the app's home. |
| S7-AC2 | S7-1 | A Google account on the invite list gets in. Any other account sees "This app is invite only. Ask admin for an invite." and stays on S7. |
| S7-AC3 | S7-1 | A signed-in person can sign out from every screen and goes back to S7. |
| S7-AC4 | S7-1 | When the app cannot be reached, S7 says "Could not reach the app. Check your internet connection, then try again." with a "Try again" button that tries the same step again. When the app answers with an error instead, S7 says "Could not sign in." and the app's message, with "Try again". |

### S5 - Dashboard (P3)

**S5-1:** As a learner, I want to open the app and see how I am doing and what to study next, so that I keep a daily habit.

**The learner sees**, for themselves only:
- a greeting by the time of day on their own clock: "Good morning, Kim" (5:00 to 11:59), "Good afternoon, Kim" (12:00 to 17:59), "Good evening, Kim" (otherwise)
- their streak of study days
- the number of studied lessons
- the number of learned words
- the number of words on their mistake list and up to 5 of those words, the most recently missed first, with a "Review" button
- "Continue": the lesson whose latest quiz run is unfinished (the most recent one), labelled "In progress" without the last score (beside the bar it would read as progress), and how many questions of that run are answered, for example "7 of 12 questions"
- a small chart of the number of answers on each of the last 7 days

The lesson list, Review and Add lesson are reached from the sidebar.

**Layout** (chosen on 03/12 from a layout prototype):
- The greeting is the page heading.
- A top row of two large blocks: "Continue" (the lesson, "In progress", a progress bar of the questions answered in that run, then "7 of 12 questions" with the "Continue" button on the same line), and the streak ("5 days in a row!").
- A learner who has answered before but has no unfinished quiz run sees "Welcome back" in Continue's place: "Pick your next lesson", "Read its notes, then take the quiz." and a "Lessons" button at the bottom left.
- Below, "My progress": studied lessons and learned words in one block, the chart of the last 7 days beside it. A small (i) button beside the heading opens a card that says what each number means: "Studied lessons: lessons where you finished at least one quiz. Reviews don't count.", "Learned words: words you got right the last 2 times.", "Answers, last 7 days: how many questions you answered each day, today included." A second press, a press outside the card or Escape closes it.
- A column on the right, "Next up": one paper card, as tall as the two rows beside it, so the top and the foot of every row line up. On top the size of the mistake list and its words in yellow highlighter, one word per line; at the foot, under a thin line, one sentence on what a review does and a full-width blue "Review" button.
- On a medium screen the right column moves under the main one. On a phone everything is one column: "Continue", the streak, "Next up", then "My progress". "Next up" is the same card on every screen.

**A new learner** (no answer yet) sees:
- in place of "Continue", a "Start here" block: "Choose your first lesson", "Open a lesson, read its notes, then take the quiz." and a "Lessons" button at the bottom left
- in "Next up", "Words you miss in quizzes will show up here." in place of the count, three empty pale highlighter strokes where the words will go, and a faded "Review" button that cannot be pressed, under "Answer a few questions first, then come back to review."
- in the streak block, the 0 in grey pencil with a dashed grey circle, not the red-pen mark: a streak not started yet. A learner who has answered before keeps the red circle at 0.

The terms streak, study day, studied lesson, learned word and mistake list are defined in [glossary.md](glossary.md), "Progress".

**Acceptance criteria:**

| # | Story | Criterion |
| --- | --- | --- |
| S5-AC1 | S5-1 | S5 is the home page: it opens after signing in and when the app's address is opened. |
| S5-AC2 | S5-1 | The streak counts study days in a row by the learner's own clock, ending today, or yesterday while today has no finished quiz run yet. A study day has at least one finished quiz run: a lesson quiz or a review with every question answered, right or wrong, counted on the day of its last answer. Answering only part of a run does not make a study day. A day without one sets it back to 0. At 0 the block reads "0 days. Finish a quiz today to start your streak.", or "...to start a new streak." for a learner who has answered before. |
| S5-AC3 | S5-1 | Studied lessons counts the lessons in which the learner has finished at least one quiz run. A review does not count. |
| S5-AC4 | S5-1 | Learned words counts the words whose latest 2 answers by the learner are right. |
| S5-AC5 | S5-1 | The dashboard shows the size of the learner's mistake list and up to 5 of its words, the most recently missed first. "Review" opens S6 with "My mistakes" chosen, or "Everything I've studied" when the mistake list is empty. |
| S5-AC6 | S5-1 | "Continue" shows the lesson with the learner's most recent unfinished quiz run, and how many of that run's questions are answered out of its total. It opens that same run in S4, in its kind of questions: the questions already answered show their answers, and the screen scrolls to the first question not answered yet. When a word of that run was edited or deleted since it started, the run cannot go on: S4 says so and offers "Start a new quiz". When there is none, a learner who has answered before sees "Welcome back" in its place, whose "Lessons" button opens S1. |
| S5-AC7 | S5-1 | The chart shows the learner's number of answers on each of the last 7 days, today included. |
| S5-AC8 | S5-1 | Every number is the signed-in learner's own. Another learner's answers never change it. |
| S5-AC9 | S5-1 | The heading greets the learner by their first name and the time of day on their own clock. |
| S5-AC10 | S5-1 | A learner with no answer yet sees "Start here" with a "Lessons" button that opens S1, and "Next up" without a count, with "Review" faded and not pressable. After their first answer the dashboard shows the usual blocks, and never "Start here" again, however long ago that answer was. |

### S1 - Lessons

**S1-1:** As a learner, I want to see all my lessons and find one quickly, so that I can choose what to study or review.

**The learner sees** a row for each lesson, with:
- title
- date, as "8 Dec" (with the year when it is not this year)
- description, if there is one, on one line
- a status, if there is one, always the same small pill:
  - "No quiz yet" while the lesson is not `READY` (`GENERATING_QUIZ` or `FAILED`). Whether the quiz is still being made or failed is shown inside the lesson (S3), not here.
  - once `READY`, if the learner has quiz answers in it: the last score, such as "Last score 40%" (a bare "100%" would read as done), while their latest quiz run is unfinished, and "Completed" once every question in that run is answered.

Level, topics and series are not shown on the row. They are used as filters.

Once friends join (after P6), a learner who is not the owner sees only the lessons the owner has shared with "Share with friends".

**The learner can:**
- search by title
- filter by level, topic or series
- open a lesson (goes to S3)
- press "Add lesson" (goes to S2), if they may add lessons (only Kim for now)

**Layout:** a ruled paper sheet with a red margin line, one row per lesson, numbered down the margin. The rows are numbered on from page to page; the numbers are not read out by screen readers. The sheet is always as tall as a full page of 8 rows: with fewer lessons the lines below stay empty, like a page written halfway.
- Top, staying on screen while the list scrolls: the title "Lessons", then the search box over the list and "Add lesson" centred over the filter column.
- The filters (level, topics, series) in a column on the right, as tall as the sheet, or as the window leaves room for when that is less. Only the list scrolls: the filter column stays on screen under the top, and the sheet keeps its rounded top edge while its rows slide under it. Level shows every option. Topic and series are each one line showing the chosen option; pressed, it opens a list of every option under it, which scrolls when they do not fit. Choosing closes the list. The chosen option is a little bolder, with a small blue tick in front of it. "Clear filters" under the groups, a solid blue pill like the Completed status, its place kept while there is nothing to clear.
- 8 lessons per page. Under the list: "1-8 of 47 lessons" and the pages: round Previous and Next buttons, the page numbers, the current page circled in blue pen. The page is kept in the address, like the search and filters, and goes back to page 1 when they change.
- On a phone only the search box stays on screen, with a "Filters" button of the same look beside it that shows the filter column; "Add lesson" is in the bottom bar, not at the top.

**Acceptance criteria:**

| # | Story | Criterion |
| --- | --- | --- |
| S1-AC1 | S1-1 | Every lesson has a row showing its title and date, and its description when it has one. |
| S1-AC2 | S1-1 | A lesson whose latest quiz run has at least one answer, but not every question answered, shows its last score, for example "Last score 40%". |
| S1-AC3 | S1-1 | A lesson whose latest quiz run has every question answered shows "Completed", with no score. |
| S1-AC4 | S1-1 | If the learner starts a new run and stops halfway, the status goes back to the last score. |
| S1-AC5 | S1-1 | A `READY` lesson with no quiz answers shows no status. |
| S1-AC6 | S1-1 | The row does not show level, topics or series. |
| S1-AC7 | S1-1 | Searching finds lessons whose title matches. Topics (use the topic filter) and vocabulary are not searched. |
| S1-AC8 | S1-1 | Filtering by level, topic or series shows only the matching lessons. Search and filters work together. |
| S1-AC9 | S1-1 | Clicking a row opens that lesson in S3. "Add lesson" opens S2. |
| S1-AC10 | S1-1 | A lesson that is not `READY` (`GENERATING_QUIZ` or `FAILED`) shows "No quiz yet". It changes by itself once the quiz is ready. |
| S1-AC11 | S1-1 | **(P3)** "Add lesson" shows only to people who may add lessons. |
| S1-AC12 | S1-1 | The statuses and scores are the signed-in learner's own. |
| S1-AC13 | S1-1 | The list shows 8 lessons per page with "1-8 of 47 lessons" and page buttons. The page is kept in the address and goes back to 1 when the search or a filter changes. |
| S1-AC14 | S1-1 | Topic and series are drop-down lists: closed, each shows the chosen option (or "All topics", "All series"); open, it lists every option and scrolls when they do not fit, with the chosen one in view. A press on an option chooses it and closes the list; the arrow keys move the choice and keep it open; Escape closes it. |
| S1-AC15 | S1-1 | Changing the search, a filter or the page keeps the current rows (or the "No lessons match" line) on screen until the new list arrives: no "Loading...", no dimming, and the sheet and filter column keep their height. |
| S1-AC16 | S1-1 | When nothing matches, the sheet says what was searched for and gives a way out in the same line: "No lessons match \"zzzq\". Clear search", or "No lessons match \"zzzq\" with these filters. Clear search" when a filter is on too. "Clear search" empties the search and keeps the filters. With filters and no search, it reads "No lessons match these filters.", and "Clear filters" above is the way out. |

### S2 - Add lesson

**S2-1:** As a lesson owner, I want to add a lesson by pasting its link, so that the app makes my notes and quiz without me copying anything by hand.

**S2-2:** As a lesson owner, I want other ways to add a lesson when the app cannot read its page, so that every lesson I study can go into the app.

**The owner fills in:**
- Link: the address of the lesson page, for example a BBC Learning English episode.
- Level: Easy, Medium or Hard. No level is chosen when the form opens.

and presses "Create lesson". The app reads the page and fills in the rest. A waiting screen shows while the notes are made, with a quiet "Cancel" that goes back to the form as it was and makes no lesson; then S3 opens on the new lesson while its quiz is being made ("Creating quiz..."). The owner fixes anything afterwards in S3 edit mode.

**Lesson info** (optional, under "Lesson info", filled in by the app from the page when left empty):
- Title.
- Description: one English sentence, at most 150 characters. It keeps the cards short and easy to scan.
- Topics: at most 5. Existing topics are shown as checkboxes; the owner can tick some or create a new topic. When none is ticked, the app ticks the existing topics that fit the page on the new lesson, and the owner unticks any wrong one in S3 edit mode. S2 does not show them before "Create lesson", so creating a lesson stays one step with one wait.
- Series, with suggestions.
- Source: a name (for example "BBC Learning English") or a link to the original page. Filled in with the page's link. Its placeholder reads "e.g. BBC Learning English", so it does not look filled in.
- Media link: a YouTube video or an audio (mp3) link.

**Other ways**, in place of the link: three tabs, Transcript (paste the text), Upload PDF, and Word list (one word or phrase per line, for a lesson with no transcript). With these, the title is required, as today.

**Layout:** two columns. On the left, one card with the Link, the level, the lesson info fields and "Create lesson". On the right, a column of the other ways (Transcript, Upload PDF, Word list) as cards; choosing one puts its fields in place of the link. On a phone the other ways come under the form.

**Acceptance criteria:**

| # | Story | Criterion |
| --- | --- | --- |
| S2-AC1 | S2-1 | Level is required. With a link, every other field is optional. With another way, the title is required too. |
| S2-AC2 | S2-1 | The description accepts at most 150 characters. |
| S2-AC3 | S2-1 | Every existing topic is shown as a checkbox. The owner can tick none, or up to 5. Once 5 are ticked, the other checkboxes are disabled. |
| S2-AC4 | S2-1 | The owner can type a new topic and add it. It is ticked straight away and counts towards the 5. |
| S2-AC5 | S2-1 | Existing series are suggested while typing. |
| S2-AC6 | S2-1 | The source field accepts either a name or a link. |
| S2-AC7 | S2-2 | The other ways have three tabs: Transcript, Upload PDF and Word list. Each tab shows its own box: pasted text, a PDF file picker, or a word list. |
| S2-AC8 | S2-1 | Pressing the button shows a waiting screen, then opens the new lesson in S3. |
| S2-AC9 | S2-1 | The button is faded and cannot be pressed until the level is chosen and there is a link, or the title is filled in and the chosen tab has content: pasted text, a chosen PDF, or at least one word in the word list. |
| S2-AC10 | S2-1 | If the notes cannot be made, the form comes back with everything the owner entered and a message. |
| S2-AC11 | S2-1 | The form opens on the Link field with "Create lesson". Lesson info fields left empty are filled in from the page; anything the owner typed is kept as typed. |
| S2-AC12 | S2-1 | With a link and no topic ticked, the new lesson gets the topics that fit the page, only from the owner's existing topics. S3 edit mode shows them ticked, and the owner can untick them. Topics ticked on S2 are kept as ticked. |
| S2-AC13 | S2-2 | When the page cannot be read, the form stays on the link (the link is kept) with "Could not read this page. Paste the transcript or upload a PDF instead." and the two other ways, paste the transcript and upload a PDF, get a soft blue highlight. The learner picks one. |
| S2-AC14 | S2-1 | "Create lesson" makes the notes and then the quiz with no further step: S3 shows "Creating quiz..." until the lesson is `READY`. |
| S2-AC15 | S2-1 | "Cancel" on the waiting screen goes back to the form with everything the owner entered, and no lesson is made. |

### S3 - Lesson detail

**S3-1:** As a learner, I want to read the notes and transcript and listen to the lesson in one place, so that I do not need Notion.

**S3-2:** As a lesson owner, I want to fix the word list after the lesson is made, so that the quiz tests the right words.

**S3-3:** As a lesson owner, I want to see and fix a lesson's info (title, description, level, topics, series, source, media link), so that it is filed and found correctly.

**S3-4:** As a lesson owner, I want to fix the summary, grammar and study tips, so that wrong or vague notes from the AI do not stay.

**S3-5 (P3):** As a learner, I want to hear how a word is said, so that I learn to say it, not only to read it.

**The learner sees** the title, the description, and one line with the level, topics, series and source (a link when the source is a URL; on a phone the series and the source go under the pills, each on its own line). Then the lesson in this order:
1. Media player, at the top, to listen or watch and read along
2. Summary, with vocabulary in bold
3. Transcript, in full. A dialogue shows speaker names. A reading shows paragraph numbers.
4. Vocabulary, one table per group, with the columns Word / phrase, Word type, Meaning and Example, and a 🔊 button beside each word **(P3)**. Example lists the sentence from the lesson (when there is a transcript), then an extra example.
5. Grammar
6. Study tips

**Layout:** one lesson card at the top holds the info line, the title, the description, the buttons ("Edit", "Start quiz" or "Create quiz") and any notice; under them the media player (a YouTube video full width, or the app's own audio player: play / pause, a bar to drag, the time); and at the bottom a "Jump to" row of buttons for each part (Summary, Transcript, Vocabulary, Grammar, Study tips). Once the card scrolls out of sight, a slim bar stays at the top of the screen with the same jump buttons, the part on screen filled blue; with audio it starts with a small play / pause button and the time, so the audio can be paused while reading. The level shows as a tag with three small bars, one filled for Easy, two for Medium, three for Hard. Then the parts above, each in its own block; Grammar and Study tips sit side by side on a wide screen. The transcript has its own scroll bar, so a long transcript does not push the rest of the page far down. In edit mode, the title becomes "Edit lesson" with "Cancel" and "Done" beside it, and three tabs show one part at a time: "Lesson info" (the lesson info fields), "Notes" (summary, grammar points, study tips) and "Words (N)" (the word list, each word with "Edit" and "Delete", and "Add word" at the end; "Edit" opens the word's form in place).

**The learner can:**
- press 🔊 to hear a word **(P3)**
- press "Start quiz" (goes to S4)

**The lesson owner can also:**
- switch to edit mode with "Edit", then press "Done" to save and leave it, or "Cancel" to leave it without saving the lesson info and notes. When something in them has changed, or a word form is open, "Cancel" first asks "Discard your changes?" with "Keep editing" and "Discard" (a small box with the pencil picture above its centred title, over the lightly blurred page). Its text names what would be lost: "Changes to Lesson info and Notes will be lost.", "The word you are editing will be lost." or "Changes to Lesson info, Notes and the word you are editing will be lost.", each followed by "Words you saved stay saved." With nothing changed it leaves straight away. Words are saved one by one, so "Cancel" does not undo them. It waits while a word is being saved, and like "Done" it then makes questions for the words edited or added
- edit the lesson info in edit mode: title, description, level, topics, series, source, media link, with the same rules as the S2 form
- edit, add or delete words in edit mode
- edit the summary, the grammar points (edit, add or delete a point: structure, usage, example) and the study tips (one per line) in edit mode. "Done" saves them with the lesson info. They do not change the questions
- press "Create quiz"
- press "Try again" when some words need new questions

**What happens when words change:**
- **Edit a word:** its questions become stale and are hidden from quizzes.
- **Add a word:** it has no questions yet, so quizzes leave it out.
- **Delete a word:** its questions are deleted. Every learner's past answers on it are kept as history, but no longer used to pick questions.

An edit affects every learner who studies the lesson: the word leaves everyone's quizzes until its new questions exist, and each learner's history stays with the word.

Each word change is saved as soon as the owner saves that word. In edit mode, a word whose questions are stale or missing is marked "Not in quiz yet", with one line under the word list saying why. A lesson whose quiz could not be made (`FAILED`) marks no single word: one line above the word list reads "This lesson has no quiz yet. Press Done, then Create quiz." Pressing "Done" saves the lesson info, then, for a `READY` lesson, makes questions only for words whose questions are stale or missing, in one AI call rather than one per edit. The lesson stays `READY` the whole time, so the quiz can still be taken, just without those words. If that fails, S3 shows "N words are not in the quiz yet." with a "Try again" button, which makes the same call. With 3 words or fewer the line names them instead of counting: "fill a void" is not in the quiz yet., "retired" and "fill a void" are not in the quiz yet.

**Lesson status:**

| Status | When | S3 shows the owner |
| --- | --- | --- |
| `GENERATING_QUIZ` | The first question bank is being made, straight after the notes. | A disabled "Creating quiz..." button. S3 checks again every few seconds until the status changes. "Edit" waits. |
| `FAILED` | Making the first question bank failed. Notes and words are kept. | "Quiz failed: could not create the quiz." and "Create quiz" to try again |
| `READY` | The question bank exists. It never goes back: editing words and making their new questions keep it `READY`. | "Start quiz" |

If making the notes fails in S2, no lesson is created: S2 shows the error and keeps the form.

**Acceptance criteria:**

| # | Story | Criterion |
| --- | --- | --- |
| S3-AC1 | S3-1 | The sections appear in the order above. A section with nothing in it is hidden. |
| S3-AC2 | S3-1 | YouTube media plays in an embedded player. An mp3 link plays in an audio player. |
| S3-AC3 | S3-1 | Vocabulary words are bold in the summary and the transcript. After a word is added, edited or deleted, the bold words follow the new word list straight away. `fromSource` is not shown. |
| S3-AC4 | S3-1 | A dialogue transcript shows the speaker of each part. A reading transcript shows paragraph numbers. |
| S3-AC5 | S3-1 | When some words need new questions, a notice says how many. |
| S3-AC6 | S3-2 | After a word is edited, its questions no longer appear in quizzes. |
| S3-AC7 | S3-2 | A new word does not appear in quizzes until it has questions. |
| S3-AC8 | S3-2 | After a word is deleted, its questions are gone, and its past answers are still stored. |
| S3-AC9 | S3-2 | "Done" makes questions only for edited and new words. The quiz can be started straight away, without those words. |
| S3-AC10 | S3-2 | If that call fails, S3 shows "N words are not in the quiz yet." and a "Try again" button. With 3 words or fewer it names them. |
| S3-AC11 | S3-3 | Under the title, S3 shows the level, topics, series and source. A source that is a URL is a link. Missing items are left out. |
| S3-AC12 | S3-3 | In edit mode the owner can change the title, description, level, topics, series, source and media link, with the same rules as the S2 form. "Done" saves them. |
| S3-AC13 | S3-4 | In edit mode the owner can change the summary, edit, add or delete grammar points, and change the study tips. "Done" saves them. No question becomes stale. The transcript cannot be edited. |
| S3-AC14 | S3-2 | **(P3)** "Edit", "Create quiz", "Try again" and the notice about words that need new questions show only to a person the lesson says may edit it. Everyone else sees "Start quiz" on a `READY` lesson and nothing else. |
| S3-AC15 | S3-5 | **(P3)** 🔊 says the word aloud in English with the browser's own speech. It costs no AI call. |
| S3-AC16 | S3-3, S3-4 | "Cancel" in edit mode leaves without saving the lesson info and notes, after "Discard your changes?" when something in them changed or a word form is open. "Cancel" waits while a word is being saved. Saved word changes stay, and their questions are made as after "Done". |

### S4 - Quiz

**S4-1:** As a learner, I want to take a quiz on one lesson in the kind of questions I choose, and have my answers saved, so that I remember the words and can see how I did.

**S4-2:** As a learner, I want to see how I did when I finish a quiz run, and which words I got wrong, so that I know what to study again.

**The quiz starts as soon as S4 opens**, in Mixed (see "Kinds of questions" below), with no start button. During the quiz the learner sees a progress bar, a "Kind of questions" menu (Mixed, Multiple choice, Fill-in), a 💡 hint for each question, and "Show mistakes" and "Restart".

**The learner can:**
- answer a question
- go to the next question
- change the kind of questions at any time, which starts a new run in that kind
- show the mistakes of this run
- restart
- go back to S3

**After the last answer**, the end-of-quiz screen shows a big score (%), the right answers out of the total ("12 / 15"), and the words answered wrong, each with its meaning. It has four buttons: "Review" (S6; **P3**), "Restart", "Show answers" and "Back to lesson" (S3). "Show answers" shows every question of the run again under the score, each marked right or wrong with the correct answer; pressed again, it hides them.

**Layout:** two columns. The left column holds the lesson title, then every question of the run, one card under another. The right column stays in view while scrolling, and holds:
- the number of questions answered ("3 of 10 answered") with the progress bar;
- a grid of numbered squares, one per question, marked as not answered, right or wrong, where pressing one scrolls to that question;
- the "Kind of questions" switch (three choices side by side, like Level on S2 and S3), "Show mistakes", "Restart" and "Back to lesson".

On the end-of-quiz screen, the score block (🏆, the %, "12 / 15 correct" and a short red-pen word) takes the top of the left column, then the buttons, then the words to study again. The red-pen word goes with the score: "Perfect!" at 100%, "Great work!" from 80%, "Good effort!" from 50%, "Keep going!" below 50%. On a phone the right column moves above the questions, and once it has scrolled away a slim bar with the count ("4 of 10") and the progress bar stays at the top.

**Answers:** a right answer turns green with a tick, a wrong one red with a cross; a right answer has no words under it. The empty answer box of a typed question shows a small "Press Enter" sign until the learner types (not on a phone).

**Acceptance criteria:**

| # | Story | Criterion |
| --- | --- | --- |
| S4-AC1 | S4-1 | Opening S4 starts a run in Mixed straight away, except from the dashboard's "Continue", which goes on with the unfinished run (S5-AC6). Choosing another kind of questions, even halfway, starts a new run in that kind. Answers already given stay saved. |
| S4-AC2 | S4-1 | The questions are picked by the rules in "How questions are picked" below. |
| S4-AC3 | S4-1 | Multiple choice: tapping an option marks it straight away. Fill-in: the empty answer box shows letter boxes, the learner types the answer and presses Enter. |
| S4-AC4 | S4-1 | After an answer, the screen scrolls to the next question by itself. |
| S4-AC5 | S4-1 | A wrong answer shows the correct answer and the example from the lesson. |
| S4-AC6 | S4-1 | Every answer is saved as an attempt. **(P3)** The attempt records its word and question type. |
| S4-AC7 | S4-1 | The progress bar shows how many questions have been answered. |
| S4-AC8 | S4-1 | "Show mistakes" shows only the questions of this run answered wrong. |
| S4-AC9 | S4-1 | "Restart" shuffles the questions and their options again. |
| S4-AC10 | S4-1 | Stale questions never appear. |
| S4-AC11 | S4-2 | After the last answer of a run, the end-of-quiz screen shows the score as a percentage and as right answers out of the total. |
| S4-AC12 | S4-2 | It lists every word answered wrong in the run, once each, with its meaning. A run with no wrong answer shows no list. |
| S4-AC13 | S4-2 | "Restart" starts a new run in the same kind, and "Back to lesson" opens S3. **(P3)** "Review" opens S6 with "My mistakes" chosen, or "Everything I've studied" when the mistake list is empty. |
| S4-AC14 | S4-2 | "Show answers" shows every question of the run under the score, each with the answer given, marked right or wrong, and the correct answer. They cannot be answered again. Pressed again, it hides them. |

### S6 - Review (P3)

**S6-1:** As a learner, I want a quiz on the words I keep getting wrong, from every lesson, so that I fix my weak words without redoing whole lessons.

**S6-2:** As a learner, I want a quiz that mixes words from many lessons, so that I review what I have learned without asking an AI to build one for me.

**The learner chooses what to review**, then the kind of questions, and presses "Start":

| Choice | Words |
| --- | --- |
| My mistakes (default) | The words on the learner's mistake list |
| Everything I've studied | Every word the learner has answered at least once |
| This week's lessons | The words of the lessons the learner answered questions in during the last 7 days |
| Pick lessons | The words of the lessons the learner ticks |

S6 opens with "My mistakes" chosen, or "Everything I've studied" when the mistake list is empty. A choice with no words is faded; word counts are not shown, to keep the list clean. **Every run has 30 questions**, and a "My mistakes" run at most 10, so a short mistake list does not ask each word many times (fewer only when the chosen words have fewer fresh questions), picked by "How questions are picked", "In a review". Then the run works like S4: progress bar, hints, "Show mistakes", "Restart" (the next run by the same rules) and the end-of-quiz screen, with these differences:
- the title is "Review", with what is reviewed and the number of questions under it ("My mistakes · 30 questions");
- each question card shows the name of the lesson its word comes from (on a wide screen at the right of the card's top line, on a phone as its own small line under it), and so does each word in "Words to study again";
- in the panel, "Change what to review" takes the place of "Back to lesson": it goes back to the choices, as they were;
- the end-of-quiz screen has no "Review" button, so "Restart" is its main button, and "Back to lesson" becomes "Back to dashboard".

A learner who has answered nothing yet sees, above the faded choices: "Answer a few questions in a lesson first. Your words will show up here."

**Layout:** the four choices as large cards in a 2 by 2 grid (one column on a phone), each with a picture and a short line under its name. Every card has an empty round ring on the right; the chosen card lifts a little with a deeper shadow and its ring fills blue (no outline, no colour change). With "Pick lessons" chosen, the lessons show under the cards as ruled rows, each with a tick box, the title, the series and the level; a long list scrolls inside its box. Under them, the kinds of questions as the same three-choice switch as S4 (Mixed, Multiple choice, Fill-in), then "Start".

**Acceptance criteria:**

| # | Story | Criterion |
| --- | --- | --- |
| S6-AC1 | S6-1 | "My mistakes" uses the words on the learner's mistake list, from every lesson. A word joins the list when the learner answers it wrong, in a lesson quiz or a review, and leaves it after 2 right answers in a row. |
| S6-AC2 | S6-2 | "Everything I've studied", "This week's lessons" and "Pick lessons" use the words listed in the table above. A choice with no words is faded and cannot be started; no word counts are shown. |
| S6-AC3 | S6-1, S6-2 | Every run has 30 questions, and a "My mistakes" run 10, or every fresh question of the chosen words when there are fewer. With as many words as the run has questions or more, each word gets 1 question; with fewer, words get more question types until the run is full. |
| S6-AC4 | S6-1, S6-2 | The kind of questions works as in S4: Mixed by default, changeable at any time, which starts a new run. |
| S6-AC5 | S6-1, S6-2 | Answers count for each word (mistake list, learned words) like any other answer. They do not change a lesson's "In progress" / "Completed" tag and do not make a lesson studied. |
| S6-AC6 | S6-1 | Each learner has their own mistake list and history. |
| S6-AC7 | S6-2 | "Pick lessons" lists the `READY` lessons the learner can see, and "Start" is faded until at least one is ticked. |
| S6-AC8 | S6-1, S6-2 | During a review each question shows the name of its word's lesson, and so does each word in "Words to study again". |
| S6-AC9 | S6-1, S6-2 | "Change what to review" goes back to the choices as they were (the choice, the ticked lessons and the kind). |

## 3. Quizzes

### Kinds of questions

|                | Multiple choice                                                                                                                              | Fill-in                                                       | Mixed                                |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- | ------------------------------------ |
| Types per word | 3, drawn from the 6 choice types: `MCQ_FILL`, `EN_TO_NATIVE`, `NATIVE_TO_EN_CHOICE`, `CONTEXT_MEANING`, `MCQ_SITUATION`, `MCQ_CORRECT_USAGE` | 2: `FILL_TYPING` and `NATIVE_TO_EN_TYPING`                    | 3: 1 fill-in type and 2 choice types |
| Answering      | Tap an option. It is marked straight away.                                                                                                   | Type the answer and press Enter. The answer box shows letter boxes. | Each question works as its own kind  |

The learner chooses how to be tested each time. Fill-in has 2 per word because only 2 typing types exist. Typing suits the desk; tapping suits a phone held in one hand.

**Type names:** each question card names its type in plain words, so a beginner knows what to do: "Fill the gap: type it" (`FILL_TYPING`), "Type the word" (`NATIVE_TO_EN_TYPING`), "Fill the gap" (`MCQ_FILL`), "Word to meaning" (`EN_TO_NATIVE`), "Meaning to word" (`NATIVE_TO_EN_CHOICE`), "Meaning in context" (`CONTEXT_MEANING`), "Which fits the situation?" (`MCQ_SITUATION`) and "Which sentence is right?" (`MCQ_CORRECT_USAGE`).

**Letter boxes:** shown faded in the empty answer box and gone once the learner starts typing. One `_` per letter, with a wider gap between words; punctuation (hyphens, apostrophes, full stops, commas) is shown as it is, and no letter is given away. "fill a void" shows as `_ _ _ _   _   _ _ _ _`, "etc." as `_ _ _.`.

**Checking a typed answer:** it must be spelt right. Case, extra spaces and curly or straight apostrophes do not matter. The question's `answer` and any of its `acceptedAnswers` count as correct. Pressing Enter in an empty box does nothing.

**Meaning to word** (`NATIVE_TO_EN_TYPING`, `NATIVE_TO_EN_CHOICE`): the card shows only the meaning in the native language, and the English sentence with the blank moves into the 💡 hint, so the learner recalls the word from its meaning. A typed answer may also be the word as listed ("run late" for "running late"), since the learner may not see the sentence.

**The 💡 hint of a fill-in question:** the word type (for example "Noun phrase", with no word count, since the letter boxes show it), the meaning when the question does not already show it ("Nghĩa: ..."), and the first letter of each word ("Bắt đầu bằng: f... a... v..."). After a typed answer, the cursor moves to the next question's box if that question is typed too; after a tapped option it does not, so a phone keyboard does not pop up.

### How questions are picked

This is a pure function, used by S4 and S6. Write its tests first (Vitest), then the code.

#### In a lesson quiz (S4)

For each word, look only at its questions that are not stale and whose type belongs to the chosen kind. Sort the types in this order:
1. Types whose most recent answer by this learner, for this word and type, was wrong.
2. Types never answered.
3. The type used least so far in this run, counted over the words already done, so that no type takes over the run.
4. Random.

Then take as many as the kind asks for, sorting each group by the rules above:
- Multiple choice: the first 3 choice types.
- Fill-in: both typing types, so 2 per word.
- Mixed: the first typing type and the first 2 choice types.

Go through the words in random order, so that rule 3 does not always favour the same words. Finally, shuffle the questions of all words together, and keep two questions about the same word at least 3 apart (at least 2 other questions between them), so the answer to one is not in view above the other. When the words are too few for that, keep them as far apart as possible.

This keeps runs short, makes each run different, and aims at what the learner got wrong without full spaced repetition. Rules 1 and 2 read the learner's history by word and question type, which every attempt records, so the history survives when a word is edited and its questions are made again.

#### In a review (S6) (P3)

1. Order the chosen words: words on the learner's mistake list first, then the words whose latest answer by the learner is the oldest, then random.
2. The run has 30 questions, or 10 for "My mistakes". With at least that many words, take that many first words and give each 1 question type, sorted by the rules above (rule 1, 2, 3, then random) within the chosen kind. Fill-in uses either typing type; Mixed keeps the share of a lesson quiz, about 1 fill-in question for every 2 choice questions.
3. With fewer words, give every word its first type, then a second type to each word in the same order, and so on, until the run is full or the chosen kind has no more types for these words.
4. Shuffle as in a lesson quiz, keeping two questions about the same word at least 3 apart when that is possible.

Words not seen for a long time come back on their own: this is the light version of spaced repetition.

## 4. Worked out by the frontend, not stored

The frontend works these out from the data. They are not saved anywhere:
- the letter boxes in a fill-in answer box (one `_` per letter)
- the number of words in a term
- the word type label: the fixed `PartOfSpeech` value shown as its English label ("Phrasal verb")
- the meaning hint
- the list of speakers
- whether a lesson is a dialogue or a reading (it is a dialogue if its segments have a `speaker`)
- which words are bold in the summary and the transcript: every vocabulary term, matched without case, where each word of the term may take a regular ending (-s, -es, -ed, -ing, with the usual spelling changes such as organising or stopped). Irregular forms (went for go) and phrasal verbs split by another word (look it up) are not bold. The summary and transcript are stored as plain text

## 5. Build order

The phases are in [product.md](product.md), "Roadmap". These are the steps inside the frontend phases.

**P1. Types and mock data.** Done on 25/11: `types.ts`, the 3 mock lessons and the mock checker.

**P2. S1-S4 on mock data, with plain UI.** Done on 01/12: the Vite app with a mock of every endpoint, S1 with search, filters and tags, S3 read and edit mode, S2 with its three tabs, and S4 in multiple choice, fill-in and mixed with letter boxes.

**P3. The rest of the first version, and the design.** Done on 26/12. Done when every screen above works on mock data and matches the design on desktop and on mobile.
1. Contract updates, in [api-contract.md](api-contract.md), "Agreed, not built yet": a lesson from a link, notes and quiz in one step, attempts that record their word and question type, a lesson that says whether the current person may edit it, review, the dashboard and signing in.
2. Done on 02/12: S2: the Link field and "Create lesson", with the other ways kept; the mock turns any link into a sample lesson. S3: the new lesson status flow.
3. Done on 02/12: S4: "Show mistakes", and the end-of-quiz screen ("Review" on it comes with step 5).
4. Done on 03/12: S1 and S3: the status labels, edit buttons only for the owner, 🔊 beside each word. S1 shows "Add lesson" only to people who may add lessons; the mock knows who is signed in.
5. Done on 03/12: S6 - Review, and "Review" on the end-of-quiz screen.
6. Done on 03/12: S5 - Dashboard as the home page (the lesson list moves to `/lessons`), and the sidebar.
7. Done on 03/12: S7 - Sign in, against a mock sign-in, and "Sign out" in the sidebar.
8. Choose the design. Kim looks at design prototypes while steps 1-7 are built with plain UI; the choice is written here before step 9. Layout chosen on 03/12: the sidebar ("Sidebar" above) and the layouts of every screen (each screen's "Layout"); look chosen on 11/12: "School notebook, calm blue".
   - Ground a light blue-grey, blocks in paper colour with rounded corners; the sidebar is ruled paper with a red margin line.
   - Calm ballpoint blue for buttons, progress bars, the current sidebar item and today in the chart.
   - Red pen only for marks: the circled streak number, short handwritten praise, the size of the mistake list and wrong answers. The same red, in plain type rather than handwriting, has two other jobs: error messages (a pale version of it edges the card of a broken page), and the paragraph numbers beside the transcript's red margin line. Nothing else is red (agreed on 25/12).
   - Yellow highlighter on vocabulary in the transcript and in "Words to study again" (not in the vocabulary tables, where every row is a word); in the summary vocabulary is bold only, so a short paragraph with many words stays calm (changed on 25/12). A light blue highlighter on grammar patterns. Both highlighters cover the whole word. The "Next up" card is paper like the other blocks, with a blue "Review" button (changed on 14/12 from a calm blue block with a yellow button).
   - Type: Nunito for all text, Itim (handwriting) only for the red pen marks. Both show Vietnamese accents.
   - Pictures: Fluent Emoji 3D (MIT licence) on S6's choice cards, S7, the end-of-quiz screen, the S4 hint (a honey pot), the S3 "Discard your changes?" box (a pencil) and the card of a broken page (the same pencil, cracked).
   - Cards that open over the page (the S3 "Discard your changes?" box, the S5 (i) card and the phone "Sign out?" card) have a light blue edge; the card of a broken page has a soft red one (agreed on 26/12).
   - On a touch screen (agreed on 26/12): text in a field is at least 16px, so iPhone Safari does not zoom in when it is tapped; changes under the pointer (hover) show only with a mouse, so they do not stay after a tap; small text buttons get a tap area about 44px tall around them, with the same look. On a phone the S4 / S6 question squares are 40px, and S3 puts the series and the source each on its own line, with no dot between them.
   - Light and dark modes from the start. Dark, chosen on 26/12: the same notebook in warm pencil graphite, dark but never near black (desk a dark warm grey, paper one step lighter, cream-white text), with the same blue, red pen and highlighters made lighter. In dark the highlighter under "bee" in Notebee is a full yellow stroke under the letters, not over them.

   A design that adds new content (not only a new look) is agreed and added to this doc first.
9. Done on 26/12: the design applied to every screen, in light and dark, on desktop and on a phone, with the small fixes held for it: arrow keys on the S2 tabs, "Transcript" said four times on S2, and the right / wrong colours defined twice (the three fixes done on 25/12).

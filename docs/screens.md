# Screens

What every screen of Notebee shows, what a person can do on it, and the rules it must pass. After the screens come the quiz rules (how questions are asked, checked and picked) and the look and feel.

Read [product.md](product.md) first for the big picture. The app's own words ("quiz run", "stale", "share link") are explained in [glossary.md](glossary.md). The data behind each screen is in [api-contract.md](api-contract.md).

## How to read this page

Each screen has three parts:
- **User stories**, such as "S1-1: As a learner, I want to see all my lessons and find one quickly, so that I can choose what to study." They say who needs the screen and why.
- **What the person sees and can do**, and the **layout** on a wide screen and on a phone. Text in quotes ("Start quiz") is the exact text on screen.
- **Acceptance criteria**: a table of rules, such as "S1-AC7: Searching finds lessons whose title matches." The screen is finished when every rule is true. Tests are named after these numbers.

Screens are numbered in the order they were first designed, not the order a person meets them.

## 1. Screens at a glance

| Screen | What it is for | Who uses it |
|---|---|---|
| S7 - Sign in | Sign in (or join) with Google | Everyone |
| S5 - Dashboard | Home page: progress, and what to do next | Every learner |
| S1 - Lessons | The lesson list, with search and filters | Every learner |
| S2 - Add lesson | Add a lesson from its link, or from a transcript, a PDF or a word list | Every learner |
| S3 - Lesson | Notes, transcript and media; editing and sharing for the owner | Every learner who can see the lesson; editing and sharing only for its owner |
| S4 - Quiz | A quiz run on one lesson, ending on the score | Every learner who can see the lesson |
| S6 - Review | A 30-question quiz run across lessons | Every learner |
| S8 - Settings | Own AI key, theme, account | Every learner |

A person usually meets them in this order: sign in, dashboard, lesson list, a lesson, its quiz. Review and Settings are reached from the sidebar. Every screen works on a laptop and on a phone, in light and in dark mode.

The people in the user stories are the roles in [product.md](product.md), "Who it is for": the **learner** (everyone), the **lesson owner** (whoever added the lesson) and the **friend** (someone studying a lesson shared with them).

## 2. On every screen

### Sidebar

Every screen except S7 has a sidebar with: Dashboard (S5), Lessons (S1), Review (S6), Add lesson (S2), Settings (S8) and Sign out.

- **On a wide screen** it is a column on the left: at the top the app name, then the person's initial and name, then the items, each with an icon and a label, and Sign out at the bottom. Sign out signs out straight away.
- **On a phone** it becomes a bar fixed at the bottom of the screen with Dashboard, Lessons, Review, Settings and Sign out, each with its icon above its label. Add lesson is a button at the top of S1 instead. Because Sign out sits right beside the other items, it asks first: a card above the bar reads "Sign out?" and "You can sign in again with Google at any time." with "Cancel" and "Sign out". Cancel, Escape or a tap outside the card closes it.

### Cards that open over the page

Some actions open a card over the page: "Share this lesson" on S3, "Discard your changes?" on S3 and "Sign out?" on a phone. They all look the same: the page behind is darkened a little and lightly blurred, and the card has a soft shadow and no border. On a phone such a card floats just above the bottom bar, 16 px from each side of the screen.

### When a page breaks

If a page breaks while it is being shown, a card takes its place, centred, with the sidebar still beside it (or in the middle of the whole screen when the whole app breaks). It shows a cracked pencil, "Something went wrong on this page", "Try again, or go back to the dashboard." and the buttons "Try again" and "Go to dashboard". The card has a soft shadow and no border, like the cards that open over a page.

When only the data cannot be loaded, the page itself still works. On S5, S3, S4 and S6, a paper card says what could not be loaded and why, with a "Try again" button. When an unfinished quiz run cannot be opened, the button on S4 is "Start a new quiz". On S1 the same words and button stand on the list's own sheet.

## 3. Screens

### S7 - Sign in

**S7-1:** As a person new to Notebee, I want to join with my Google account, so that I can start without making up a password.

**S7-2:** As a learner, I want to sign in with my Google account, so that my lessons and progress are mine.

**S7-3:** As a friend who was sent a share link, I want to know why I am asked to sign in, so that I trust the page and get to the lesson.

**The person sees** the app name, "Your English notes, quizzes and reviews in one notebook.", a "Sign in with Google" button, and under it "New here? Signing in with Google makes your account." and a "Privacy policy" link. There is no separate sign-up: the first sign-in makes the account. Every other page opens S7 first when nobody is signed in.

When S7 opens from a share link, it adds one line above the button: "Sign in to see the lesson your friend shared with you."

**Layout:**
- On a wide screen, a split screen. One half is ruled blue paper with a red margin line, an open book, a pencil and a bee; the bee drifts slowly up and down (and stays still for people who turn off motion). The other half holds the sign-in part.
- On a phone the whole page is the ruled paper, and the sign-in part sits on it, to the right of the red margin line.
- While the app checks whether someone is signed in, and while signing in, the button shows a slowly spinning ring and "Signing in..." and cannot be pressed.

**Acceptance criteria:**

| # | Story | Criterion |
| --- | --- | --- |
| S7-AC1 | S7-2 | A person who is not signed in sees S7, whatever page they opened. After signing in they land on the page they opened, or S5 when they opened the app's home. |
| S7-AC2 | S7-1 | Any Google account can sign in. The first sign-in makes the account and opens S5 as a new learner. |
| S7-AC3 | S7-2 | A signed-in person can sign out from every screen and goes back to S7. Otherwise they stay signed in until they have not used the app for 30 days. |
| S7-AC4 | S7-2 | When the app cannot be reached, S7 says "Could not reach the app. Check your internet connection, then try again." with a "Try again" button that tries the same step again. When the app answers with an error instead, S7 says "Could not sign in." and the app's message, with "Try again". |
| S7-AC5 | S7-1 | "Privacy policy" opens the privacy policy. |
| S7-AC6 | S7-3 | Opened from a share link, S7 shows "Sign in to see the lesson your friend shared with you.", and after signing in the friend lands on that lesson (S3). |

### S5 - Dashboard

**S5-1:** As a learner, I want to open the app and see how I am doing and what to study next, so that I keep a daily habit.

**The learner sees**, about themselves only:
- a greeting by the time of day on their own clock: "Good morning, Kim" (5:00 to 11:59), "Good afternoon, Kim" (12:00 to 17:59), "Good evening, Kim" (any other time);
- their streak of study days;
- how many lessons they have studied;
- how many words they have learned;
- how many words are on their mistake list, up to 5 of those words (the most recently missed first) and a "Review" button;
- "Continue": the lesson they are halfway through (their most recent unfinished quiz run), labelled "In progress", with how many questions of that run they have answered, for example "7 of 12 questions";
- a small chart of how many questions they answered on each of the last 7 days.

**Layout:**
- The greeting is the page heading.
- A top row of two large blocks: "Continue" (the lesson, "In progress", a progress bar, then "7 of 12 questions" with the "Continue" button on the same line), and the streak ("5 days in a row!"). The last score is not shown here: next to the progress bar it would look like progress.
- A learner who has answered before but has no unfinished run sees "Welcome back" in place of Continue: "Pick your next lesson", "Read its notes, then take the quiz." and a "Lessons" button at the bottom left.
- Below, "My progress": studied lessons and learned words in one block, the chart beside it. A small (i) button beside the heading opens a card explaining each number: "Studied lessons: lessons where you finished at least one quiz. Reviews don't count.", "Learned words: words you got right on 2 different days, at least once by typing.", "Answers, last 7 days: how many questions you answered each day, today included." Pressing (i) again, pressing outside the card or Escape closes it.
- On the right, "Next up": one paper card, as tall as the two rows beside it. On top, the size of the mistake list and its words in yellow highlighter, one per line; at the foot, under a thin line, one sentence on what a review does and a full-width blue "Review" button.
- On a medium screen "Next up" moves under the main column. On a phone everything is one column: Continue, the streak, Next up, then My progress.

**A new learner** (no answer yet) sees:
- in place of Continue, "Start here": "Choose your first lesson", "Open a lesson, read its notes, then take the quiz." and a "Lessons" button;
- in Next up, "Words you miss in quizzes will show up here." instead of the count, three empty pale highlighter strokes where the words will go, and a faded "Review" button that cannot be pressed, under "Answer a few questions first, then come back to review.";
- in the streak block, a 0 in grey pencil with a dashed grey circle: a streak not started yet. A learner who has answered before keeps the red-pen circle at 0.

**Acceptance criteria:**

| # | Story | Criterion |
| --- | --- | --- |
| S5-AC1 | S5-1 | S5 is the home page: it opens after signing in and when the app's address is opened. |
| S5-AC2 | S5-1 | The streak counts study days in a row by the learner's own clock, ending today, or yesterday while today has no finished quiz run yet. A study day has at least one finished quiz run: a lesson quiz or a review with every question answered, right or wrong, counted on the day of its last answer. Answering only part of a run does not make a study day. A day without one sets the streak back to 0. At 0 the block reads "0 days. Finish a quiz today to start your streak.", or "...to start a new streak." for a learner who has answered before. |
| S5-AC3 | S5-1 | Studied lessons counts the lessons in which the learner has finished at least one quiz run. A review does not count. |
| S5-AC4 | S5-1 | Learned words counts the words the learner has got right on at least 2 different days, by the learner's own clock, with at least 1 typed answer among them, and no wrong answer since. A word its owner deletes later still counts. |
| S5-AC5 | S5-1 | The dashboard shows the size of the learner's mistake list and up to 5 of its words, the most recently missed first. "Review" opens S6 with "My mistakes" chosen, or "Everything I've studied" when the mistake list is empty. |
| S5-AC6 | S5-1 | "Continue" shows the lesson with the learner's most recent unfinished quiz run, and how many of that run's questions are answered out of its total. It opens that same run in S4, in its kind of questions: answered questions show their answers, and the page scrolls to the first question not answered yet. When a word of that run was edited or deleted since it started, the run cannot go on: S4 says so and offers "Start a new quiz". When there is no unfinished run, a learner who has answered before sees "Welcome back", whose "Lessons" button opens S1. |
| S5-AC7 | S5-1 | The chart shows the learner's number of answers on each of the last 7 days, today included. |
| S5-AC8 | S5-1 | Every number is the signed-in learner's own. Another learner's answers never change it, even on a shared lesson. |
| S5-AC9 | S5-1 | The heading greets the learner by their first name and the time of day on their own clock. |
| S5-AC10 | S5-1 | A learner with no answer yet sees "Start here" with a "Lessons" button that opens S1, and "Next up" without a count, with "Review" faded and not pressable. After their first answer the dashboard shows the usual blocks, and never "Start here" again. |
| S5-AC11 | S5-1 | When a lesson is no longer shared with the learner: its words leave the mistake list on S5, and "Continue" does not offer a run on it ("Welcome back" shows instead when there is no other unfinished run). The streak, the chart, studied lessons and learned words do not change. |

### S1 - Lessons

**S1-1:** As a learner, I want to see all my lessons and find one quickly, so that I can choose what to study or review.

**S1-2:** As a learner, I want to tell my own lessons from the ones friends shared with me, so that I know which ones I can change.

**The learner sees** every lesson they can see: the ones they own, and the ones shared with them that they have opened. Each lesson is one row with:
- the title, and a small link icon after it when it is the learner's own lesson and is shared;
- the date, as "8 Dec" (with the year when it is not this year), and "Shared by Lan" when someone else owns it;
- the description, on one line;
- a status, when there is one, always the same small pill:
  - "No quiz yet" while the lesson is not `READY` (`GENERATING_QUIZ` or `FAILED`). Which of the two it is shows on S3, not here.
  - Once `READY`, if the learner has answers in it: "Last score 40%" while their latest quiz run is unfinished, and "Completed" once every question of that run is answered. (A bare "100%" would look like "done".)

Level, topics and series are not on the row. They are used as filters.

**The learner can:**
- search by title;
- filter by whose lessons (All, Mine, Shared with me), level, topic and series;
- open a lesson (S3);
- press "Add lesson" (S2).

**Layout:** a ruled paper sheet with a red margin line, one row per lesson, numbered down the margin. The numbers carry on from page to page, and screen readers do not read them. The sheet is always as tall as a full page of 8 rows; with fewer lessons the lines below stay empty, like a page written halfway.
- At the top, staying on screen while the list scrolls: the title "Lessons", then the search box over the list and "Add lesson" over the filter column.
- The filters in a column on the right: "Lessons" (All, Mine, Shared with me), then level, topic and series. The column is as tall as the sheet, or as the window allows. Only the list scrolls; the filter column stays put. In a low window its options sit closer together, and when they still do not fit, the column scrolls on its own. Whose lessons and level show every option. Topic and series are each one line showing the chosen option; pressed, it opens a list of every option, which scrolls when they do not fit and opens upwards when there is no room below. The chosen option is a little bolder, with a small blue tick in front. "Clear filters" sits under the groups as a solid blue pill; its place is kept even when there is nothing to clear.
- 8 lessons per page. Under the list: "1-8 of 47 lessons" and the pages: round Previous and Next buttons, the page numbers, the current page circled in blue pen.
- On a phone: "Add lesson" is a button at the top, and only the search box stays on screen as the list scrolls, with a "Filters" button beside it that opens the filter column. Each row shows the title, the description, and one line with the date (and "Shared by...") and the status.

**Acceptance criteria:**

| # | Story | Criterion |
| --- | --- | --- |
| S1-AC1 | S1-1 | Every lesson the learner can see has a row showing its title and date, and its description when it has one. |
| S1-AC2 | S1-1 | A lesson whose latest quiz run has at least one answer, but not every question answered, shows its last score, for example "Last score 40%". |
| S1-AC3 | S1-1 | A lesson whose latest quiz run has every question answered shows "Completed", with no score. |
| S1-AC4 | S1-1 | If the learner starts a new run and stops halfway, the status goes back to the last score. |
| S1-AC5 | S1-1 | A `READY` lesson with no answers from the learner shows no status. |
| S1-AC6 | S1-1 | The row does not show level, topics or series. |
| S1-AC7 | S1-1 | Searching finds lessons whose title matches. Topics (use the topic filter) and vocabulary are not searched. |
| S1-AC8 | S1-1 | Filtering by whose lessons, level, topic or series shows only the matching lessons. Search and filters work together. |
| S1-AC9 | S1-1 | Pressing a row opens that lesson in S3. "Add lesson" opens S2. |
| S1-AC10 | S1-1 | A lesson that is not `READY` shows "No quiz yet". It changes by itself once the quiz is ready. |
| S1-AC11 | S1-2 | A lesson owned by someone else shows "Shared by" and the owner's first name. The learner's own shared lessons show a link icon after the title, read by screen readers as "shared by link". Private lessons show neither. |
| S1-AC12 | S1-1 | The statuses and scores are the signed-in learner's own. |
| S1-AC13 | S1-1 | The list shows 8 lessons per page with "1-8 of 47 lessons" and page buttons. The page, the search and the filters are kept in the page address, and the page goes back to 1 when the search or a filter changes. |
| S1-AC14 | S1-1 | Topic and series are drop-down lists: closed, each shows the chosen option (or "All topics", "All series"); open, it lists every option and scrolls when they do not fit, with the chosen one in view. A press on an option chooses it and closes the list; the arrow keys move the choice and keep it open; Escape closes it. |
| S1-AC15 | S1-1 | Changing the search, a filter or the page keeps the current rows (or the "No lessons match" line) on screen until the new list arrives: no "Loading...", no dimming, and the sheet and filter column keep their height. |
| S1-AC16 | S1-1 | When nothing matches, the sheet says what was searched for and offers a way out in the same line: "No lessons match \"zzzq\". Clear search", or "No lessons match \"zzzq\" with these filters. Clear search" when a filter is on too. "Clear search" empties the search and keeps the filters. With filters and no search it reads "No lessons match these filters.", and "Clear filters" is the way out. |
| S1-AC17 | S1-2 | "Mine" shows only the learner's own lessons, "Shared with me" only lessons other people shared with them, "All" both. |

### S2 - Add lesson

**S2-1:** As a learner, I want to add a lesson by pasting its link, so that the app makes my notes and quiz without me copying anything by hand.

**S2-2:** As a learner, I want other ways to add a lesson when the app cannot read its page, so that every lesson I study can go into the app.

**S2-3:** As a learner on the free plan, I want to know how many free lessons I have left today, so that I am not surprised when I run out.

The learner who adds a lesson becomes its owner.

**The owner fills in:**
- **Link**: the address of the lesson page, for example a BBC Learning English episode.
- **Level**: Easy, Medium or Hard. None is chosen when the form opens.

and presses "Create lesson". The app reads the page and fills in the rest. A waiting screen shows while the notes are made, with a quiet "Cancel" that goes back to the form as it was and makes no lesson. Then S3 opens on the new lesson while its quiz is being made ("Creating quiz..."). The owner fixes anything afterwards in S3's edit mode.

**Lesson info** (optional, under "Lesson info"; anything left empty is filled in from the page):
- Title.
- Description: one English sentence, 150 characters at most, to keep rows short and easy to scan.
- Topics: up to 5. The owner's existing topics are shown as tick boxes; the owner can tick some or type a new one. When none is ticked, the app ticks the existing topics that fit the page, and the owner can untick a wrong one later in S3. S2 does not show them before "Create lesson", so making a lesson stays one step with one wait.
- Series, with suggestions as the owner types.
- Source: a name (for example "BBC Learning English") or a link to the original page. Filled in with the page's link. Its placeholder reads "e.g. BBC Learning English", so it does not look filled in.
- Media link: a YouTube video or an audio (mp3) link.

**Other ways**, instead of the link: three tabs, Transcript (paste the text), Upload PDF, and Word list (one word or phrase per line, for a lesson with no transcript). With these the title is required. A PDF can be 10 MB at most, with or without an own AI key.

**Free lessons:** under "Create lesson", a line says how many free lessons are left today, for example "1 of 2 free lessons left today.", with a "Use my own key" link to S8. While something is still missing in the form, that is said above this line. A learner with their own AI key sees "Uses your own AI key" instead. When no free lesson is left, a note at the top of the form reads "You have used today's 2 free lessons" and "Add your own AI key to keep adding lessons now, or come back tomorrow. Your lessons, quizzes and reviews all still work.", with an "Add my key" button that opens S8, and "Create lesson" cannot be pressed. The line under it then reads "0 of 2 free lessons left today", without the link. If the app's monthly AI budget is used up, the note reads "Free lessons are paused until next month" and "Notebee has used up its free AI budget for this month. Add your own AI key to keep adding lessons now. Your lessons, quizzes and reviews all still work.", also with "Add my key". "Create lesson" cannot be pressed, and the line beside it reads "No free lessons until next month". The title and the explanation in these notes are small enough for the title to stay on one line on a laptop, with clear space before the button. "Today" follows the learner's own clock, for free lessons and for the daily limit of new questions after edits (S3).

**Too many tries:** a lesson that fails or is cancelled uses up no free lesson, but a learner without an own AI key can have the AI start on 10 lessons a day at most. After that, "Create lesson" makes no lesson and the form comes back with a note: "You have tried too many times today. Come back tomorrow, or add your own AI key.", with "Add my key".

**When the own AI key stops working:** after "Create lesson", a red note at the top of the form reads "Your AI key does not work any more" and "No lesson was made. Check your key in Settings, then press "Create lesson" again.", with a "Check my key" button that opens S8.

**Going to Settings and back:** what was typed in the form is still there after "Add my key", "Use my own key" or "Check my key".

**Very long lessons:** a free lesson can hold up to 50,000 characters of text (pasted, or read from the link or the PDF) or a list of 50 words. This is rare. Over the limit, no lesson is made and the form keeps everything the owner entered. A note right under the box says what is too long and offers "Add my key", which opens S8. It looks like the "You have used today's 2 free lessons" note. "Create lesson" cannot be pressed until the owner changes the text, list, link or PDF, and the line beside it says what to do. With their own AI key a lesson can hold 500,000 characters or 500 words, and a PDF file still 10 MB. Over those limits the note has no "Add my key": it reads "This text is too long" and "A lesson can hold 500,000 characters. Use a shorter part.", or "This list is too long" and "A lesson can hold 500 words. Take some out."

| What is too long | When the note shows | The note says | Beside "Create lesson" |
| --- | --- | --- | --- |
| Transcript | As soon as it is pasted | "This text is too long for a free lesson" and "A free lesson can hold 50,000 characters, about 1 hour of speech. Paste a shorter part, or add your own AI key to use all of it." | "Shorten the text first." |
| Word list | As soon as it is typed or pasted | "This list is too long for a free lesson" and "A free lesson can hold 50 words. Take some out, or add your own AI key to use them all." | "Shorten the list first." |
| Link | After "Create lesson", once the app has read the page | "This page is too long for a free lesson" and "A free lesson can hold 50,000 characters, about 1 hour of speech. Paste just the part you want as a transcript, or add your own AI key to use the whole page." Transcript gets a soft blue highlight. | "Use a shorter page first." |
| PDF | After "Create lesson", once the app has read the file | "This PDF is too long for a free lesson" and "A free lesson can hold 50,000 characters, about 1 hour of speech. Choose a shorter PDF, or add your own AI key to use all of it." | "Choose a shorter PDF first." |
| PDF file over 10 MB, with an own AI key too | As soon as it is chosen | "This PDF is too big" and "A PDF can be 10 MB at most. Choose a smaller file, or paste the text as a transcript." There is no "Add my key", because a key does not change this limit. | "Choose a smaller PDF first." |

**A word or phrase over 100 characters** in the word list shows a red line under the box as soon as it is there: "Each word or phrase can be 100 characters at most." "Create lesson" cannot be pressed until it is shorter, and the line beside it says "Shorten the list first."

While a transcript or a word list is too long, the count under the box shows the limit too, for example "62,220 of 50,000 characters" or "64 of 50 words". The note goes away as soon as it is short enough.

**Layout:** two columns. On the left, one card with the link, the level, the lesson info and "Create lesson". On the right, the other ways (Transcript, Upload PDF, Word list) as cards; choosing one puts its fields in place of the link. On a phone the other ways come under the form.

**Acceptance criteria:**

| # | Story | Criterion |
| --- | --- | --- |
| S2-AC1 | S2-1 | Level is required. With a link, every other field is optional. With another way, the title is required too. |
| S2-AC2 | S2-1 | The description accepts 150 characters at most. |
| S2-AC3 | S2-1 | Every existing topic of the owner is shown as a tick box. The owner can tick none, or up to 5. Once 5 are ticked, the others cannot be ticked. |
| S2-AC4 | S2-1 | The owner can type a new topic and add it. It is ticked straight away and counts towards the 5. |
| S2-AC5 | S2-1 | The owner's existing series are suggested while typing. |
| S2-AC6 | S2-1 | The source field accepts either a name or a link. |
| S2-AC7 | S2-2 | The other ways have three tabs: Transcript, Upload PDF and Word list. Each shows its own box: pasted text, a PDF file picker, or a word list. |
| S2-AC8 | S2-1 | Pressing "Create lesson" shows a waiting screen, then opens the new lesson in S3. |
| S2-AC9 | S2-1 | "Create lesson" is faded and cannot be pressed until the level is chosen and there is a link, or the title is filled in and the chosen tab has content (pasted text, a chosen PDF, or at least one word). |
| S2-AC10 | S2-1 | If the notes cannot be made, the form comes back with everything the owner entered and a message. |
| S2-AC11 | S2-1 | The form opens on the Link field. Lesson info left empty is filled in from the page; anything the owner typed is kept as typed. |
| S2-AC12 | S2-1 | With a link and no topic ticked, the new lesson gets the topics that fit the page, only from the owner's existing topics. S3's edit mode shows them ticked, and the owner can untick them. Topics ticked on S2 are kept. |
| S2-AC13 | S2-2 | When the page cannot be read, the form stays on the link (the link is kept) with "Could not read this page. Paste the transcript or upload a PDF instead.", and Transcript and Upload PDF get a soft blue highlight. |
| S2-AC14 | S2-1 | "Create lesson" makes the notes and then the quiz with no further step: S3 shows "Creating quiz..." until the lesson is `READY`. |
| S2-AC15 | S2-1 | "Cancel" on the waiting screen goes back to the form with everything the owner entered, and no lesson is made. |
| S2-AC16 | S2-3 | Without an own AI key, the form says how many of the 2 free lessons are left today, with "Use my own key". With an own key it says "Uses your own AI key". |
| S2-AC17 | S2-3 | With no free lesson left, the form shows the "You have used today's 2 free lessons" note with "Add my key", and "Create lesson" cannot be pressed. A lesson whose notes could not be made does not use up a free lesson. The 2 free lessons are counted by day on the learner's own clock. |
| S2-AC18 | S2-3 | Without an own AI key, a text over 50,000 characters or a list of over 50 words makes no lesson and uses up no free lesson. The form keeps everything the owner entered, says what is too long and offers "Add my key", straight away for a pasted text or a list, and after "Create lesson" for a link or a PDF. With an own key the limits are 500,000 characters and 500 words. |
| S2-AC19 | S2-2 | A PDF over 10 MB makes no lesson and uses up no free lesson, with or without an own AI key. The form keeps everything the owner entered and says that the file is too big, as soon as it is chosen. |
| S2-AC20 | S2-3 | When the learner's own AI key stops working, "Create lesson" makes no lesson: the form keeps everything the owner entered and says that the key does not work. The app never uses a free lesson instead. |
| S2-AC21 | S2-3 | While the app's monthly AI budget is used up, a learner without an own AI key sees the "Free lessons are paused until next month" note with "Add my key", and "Create lesson" cannot be pressed. |
| S2-AC22 | S2-3 | What was typed in the form is still there after going to S8 from one of the form's buttons or links and coming back. |
| S2-AC23 | S2-3 | Without an own AI key, after the AI has started on 10 lessons in one day (by the learner's own clock), "Create lesson" makes no lesson: the form keeps everything the owner entered, says that they have tried too many times today and offers "Add my key". Lessons that failed or were cancelled count as tries; a page or PDF that could not be read does not. |
| S2-AC24 | S2-1 | No text can be longer than its limit in [api-contract.md](api-contract.md), "Editing". A box for one text takes no more characters at its limit. A word or phrase over 100 characters in the word list shows a red line and stops "Create lesson". S3's edit mode has the same limits; there a study tip that is too long, or a 51st one, is refused on "Done", with a message. |

### S3 - Lesson

**S3-1:** As a learner, I want to read the notes and transcript and listen to the lesson in one place, so that I do not need Notion.

**S3-2:** As a lesson owner, I want to fix the word list after the lesson is made, so that the quiz tests the right words.

**S3-3:** As a lesson owner, I want to see and fix a lesson's info (title, description, level, topics, series, source, media link), so that it is filed and found correctly.

**S3-4:** As a lesson owner, I want to fix the summary, grammar and study tips, so that wrong or vague notes from the AI do not stay.

**S3-5:** As a learner, I want to hear how a word is said, so that I learn to say it, not only read it.

**S3-6:** As a lesson owner, I want to share a lesson with a friend by link, and stop sharing it when I like, so that friends can study my lessons without being able to change them.

**S3-7:** As a friend, I want to study a lesson someone shared with me, so that I can learn from it without making it myself.

**S3-8:** As a lesson owner, I want to delete a lesson I no longer want, so that my lesson list holds only what I study.

**The learner sees** the title, the description, and one line with the level, topics, series, source (a link when it is a web address) and, on someone else's lesson, "Shared by" and the owner's first name. Then the lesson, in this order:
1. Media player, to listen or watch while reading along.
2. Summary, with vocabulary in bold.
3. Transcript, in full. A dialogue shows the speakers' names; a reading shows paragraph numbers.
4. Vocabulary, one table per group, with the columns Word / phrase, Word type, Meaning and Example, and a 🔊 button beside each word. Example gives the sentence from the lesson (when there is a transcript), then one more example.
5. Grammar.
6. Study tips.

**Layout:**
- One lesson card at the top holds the info line, the title, the description, the buttons and any notice; under them the media player (a YouTube video full width, or the app's own audio player: play / pause, a bar to drag, the time); and at the bottom a "Jump to" row with a button for each part (Summary, Transcript, Vocabulary, Grammar, Study tips).
- The owner's buttons are "Edit", "Share", a "More" button (three dots) and "Start quiz" (or "Create quiz"). "More" opens a small menu with "Delete lesson". Everyone else sees only "Start quiz".
- Once the card scrolls out of sight, a slim bar stays at the top of the screen with the same jump buttons; the part on screen is filled blue. With audio, the bar starts with a small play / pause button and the time, so the audio can be paused while reading.
- The level shows as a tag with three small bars: one filled for Easy, two for Medium, three for Hard.
- Each part has its own block. Grammar and Study tips sit side by side on a wide screen. The transcript has its own scroll bar, so a long transcript does not push the rest far down.
- A lesson made from a link always shows a link to the exact page it came from, not to the site's home page, to the owner and to friends alike. When the source is a name, that name is the text of the link; otherwise the text is the site's address, such as "bbclearningenglish.com". Changing or clearing the source in edit mode does not remove the link.
- On a phone the series and the source go under the level and topic tags, each on its own line.

**The learner can:**
- press 🔊 to hear a word;
- press "Start quiz" (S4).

**The owner can also:**
- press "Edit" to enter edit mode (see "Editing" below);
- press "Share" to share the lesson (see "Sharing" below);
- delete the lesson (see "Deleting a lesson" below);
- press "Create quiz" when making the first quiz failed;
- press "Try again" when some words still need new questions.

#### Editing

In edit mode the title becomes "Edit lesson", with "Cancel" and "Done" beside it, and three tabs show one part at a time:
- "Lesson info": the same fields and rules as on S2.
- "Notes": the summary, the grammar points (edit, add or delete a point: its pattern, how it is used, an example) and the study tips (one per line).
- "Words (N)": the word list, each word with "Edit" and "Delete", and "Add word" at the end. "Edit" opens the word's form in place.

"Done" saves the lesson info and notes and leaves edit mode. "Cancel" leaves without saving them. If something in them has changed, or a word form is open, "Cancel" first asks "Discard your changes?" with "Keep editing" and "Discard" (a small card with a pencil picture). Its text says what would be lost: "Changes to Lesson info and Notes will be lost.", "The word you are editing will be lost." or "Changes to Lesson info, Notes and the word you are editing will be lost.", each followed by "Words you saved stay saved." With nothing changed, Cancel leaves straight away.

Words are saved one at a time, as soon as the owner saves each word, so "Cancel" does not undo them. What happens to a word's questions:
- **Edit a word:** its questions become stale and are hidden from quizzes.
- **Add a word:** it has no questions yet, so quizzes leave it out.
- **Delete a word:** no new quiz or review asks about it, and it leaves every mistake list. Every learner's past answers on it are kept and still count for their streak, chart and learned words.

A learner who has a quiz or review on screen at that moment can still finish it, edited and deleted words included, and the answers are saved.

An edit affects everyone who studies the lesson, friends included: the word leaves everyone's quizzes until its new questions exist, and each learner's history stays with the word.

In edit mode, a word whose questions are stale or missing is marked "Not in quiz yet", with one line under the word list saying why. A lesson whose first quiz failed (`FAILED`) marks no single word; one line above the word list reads "This lesson has no quiz yet. Press Done, then Create quiz."

Leaving edit mode (with "Done", or with "Cancel" after a word was saved) makes questions for every word whose questions are stale or missing, in one AI call. The lesson stays `READY` the whole time, so the quiz can still be taken without those words. If the call fails, S3 shows "N words are not in the quiz yet." with "Try again", which makes the same call. With 3 words or fewer the line names them: "\"fill a void\" is not in the quiz yet.", "\"retired\" and \"fill a void\" are not in the quiz yet." Without an own AI key one call makes questions for 50 words at most; when more need them, the same line and "Try again" show for the rest. This call counts towards the owner's daily limit of 10, unless it fails; when the limit is reached, the line says so and offers "Add my key" instead of "Try again".

When new questions cannot be made for one of these reasons, the line goes on after "... not in the quiz yet.":

| Reason | The line goes on | Button |
|---|---|---|
| The 10 times today are used | "You have made new questions 10 times today. Come back tomorrow, or add your own AI key to make more now." | "Add my key" |
| The app's monthly AI budget is used up | "Free new questions are paused until next month. Add your own AI key to make them now." | "Add my key" |
| The own AI key stopped working | "Your AI key does not work any more. Check it in Settings, then try again." | "Check my key" |

Both buttons open S8. When the own key stops working while the first quiz is made, the red line reads "Quiz failed: could not create the quiz. Your AI key does not work any more. Check it in Settings, then press "Create quiz".", with "Check my key". When "Create quiz" is pressed after its 10 times today are used, no quiz is made and the line reads "Quiz failed: could not create the quiz. You have tried too many times today. Come back tomorrow, or add your own AI key.", with "Add my key" instead of "Create quiz". In all these lines the icon is level with the first line of text.

#### Lesson status

| Status | When | S3 shows the owner |
| --- | --- | --- |
| `GENERATING_QUIZ` | The first question bank is being made, straight after the notes. | A faded "Creating quiz..." button. S3 checks again every few seconds until the status changes. "Edit" and "Delete lesson" wait. "Share" works: a friend can read the notes in the meantime. |
| `FAILED` | Making the first question bank failed, or took longer than 3 minutes. Notes and words are kept. | "Quiz failed: could not create the quiz." and "Create quiz" to try again, which uses up no free lesson and does not count towards the daily limit of 10 for new questions. Without an own AI key it works 10 times a day at most, over all lessons together. |
| `READY` | The question bank exists. It never goes back: editing words and making their new questions keep it `READY`. | "Start quiz" |

If making the notes fails on S2, no lesson is made: S2 shows the error and keeps the form.

#### Sharing

"Share" opens the "Share this lesson" card with a "Share by link" switch, off for a new lesson. Under its name the switch says "Off" or "On: anyone with the link".
- **Off:** "Only you can see this lesson. Turn on sharing to get a link to send to a friend."
- **On:** the card grows smoothly to show the link in a field with a "Copy link" button, and three lines: "Your friend signs in with Google, studies this lesson and does its quizzes.", "Only you can change it. Their answers and scores stay private, and so do yours." and "Turn sharing off and this link stops working at once. Turning it on again makes a new link."
- "Copy link" copies the link and turns green with "Copied" for 2 seconds, then goes back to "Copy link". If the browser does not allow it, the link is selected and a line says "Could not copy the link. Copy it from the box."
- If sharing cannot be turned on or off, the switch goes back and the card says "Could not turn sharing on: ..." or "Could not turn sharing off: ...", with the reason from the server. If the card was closed in the meantime, it opens again to say so.
- "Done", Escape or a press outside the card closes it.

A friend who opens the link (signing in first if needed, see S7) lands on the lesson. From then on it is in their lesson list under "Shared with me", and its words can be in their reviews. They see the lesson as above, with "Shared by" and the owner's name, and only "Start quiz".

When the owner turns sharing off, one rule decides what each friend keeps: **what already happened stays; what invites them to study the lesson again goes.** For example, Kim turns off a lesson Minh has studied:
- **It goes:** the lesson leaves Minh's lesson list; its words leave Minh's mistake list and every review choice; if Minh's latest unfinished quiz run was on it, "Continue" shows "Welcome back" instead.
- **It stays:** Minh's streak and the chart of the last 7 days (Minh did study on those days), and the studied lessons and learned words counts (what Minh learned is still learned; a number should never drop because of something someone else did).
- **A quiz or review Minh has open can still be finished**, and its answers are saved. A new quiz on the lesson cannot be started.
- **Nothing is deleted.** Minh's answers stay stored. If Kim turns sharing on again and Minh opens the new link, the lesson comes back with Minh's scores, statuses and mistakes as they were.

A friend who opens the old link, or opens the lesson from an old page, sees a card: "This link no longer works", "The person who shared this lesson turned the link off or deleted the lesson. Ask them if you still need it." and "Go to dashboard".

#### Deleting a lesson

Only the owner can delete a lesson. "Delete lesson" is in two places: in the "More" menu on the lesson, and at the end of the "Lesson info" tab in edit mode. Both open the same card:
- "Delete this lesson?", then "[The lesson's title] and its notes, words and quiz will be gone for good. You cannot undo this." and "Your streak and learned words stay."
- While sharing is on, it also says "Friends you shared it with will lose it too."
- The buttons are "Keep lesson" and a red "Delete lesson". The card opens on "Keep lesson"; Escape or a press outside the card keeps the lesson too.
- "Delete lesson" reads "Deleting..." while it works, then the app goes to the lesson list. If it fails, the card stays open with "Could not delete the lesson. Try again."

After that:
- **It goes, for the owner and every friend:** the lesson, its notes, words and questions. It leaves the lesson list, the mistake list, every review choice and "Continue". Its share link stops working.
- **It stays, for each of them:** the streak, the chart of the last 7 days, and the studied lessons and learned words counts, as when sharing is turned off.
- **A quiz or review that is already open** can still be finished, as when sharing is turned off.
- **The free lesson is not given back:** a lesson made and deleted on the same day still counts as one of the day's 2.

**Acceptance criteria:**

| # | Story | Criterion |
| --- | --- | --- |
| S3-AC1 | S3-1 | The parts appear in the order above. A part with nothing in it is hidden. |
| S3-AC2 | S3-1 | YouTube media plays in an embedded player. An mp3 link plays in the app's audio player. |
| S3-AC3 | S3-1 | Vocabulary words are bold in the summary and highlighted in the transcript. After a word is added, edited or deleted, this follows the new word list straight away. `fromSource` is not shown. |
| S3-AC4 | S3-1 | A dialogue transcript shows the speaker of each part. A reading transcript shows paragraph numbers. |
| S3-AC5 | S3-2 | When some words need new questions, a notice tells the owner how many. |
| S3-AC6 | S3-2 | After a word is edited, no new quiz or review asks its old questions. |
| S3-AC7 | S3-2 | A new word does not appear in quizzes until it has questions. |
| S3-AC8 | S3-2 | After a word is deleted, no new quiz or review asks about it. Its past answers are still stored, and nobody's streak, chart or learned words change. |
| S3-AC9 | S3-2 | Leaving edit mode makes questions only for edited and new words. The quiz can be started straight away, without those words. |
| S3-AC10 | S3-2 | If that call fails, S3 shows "N words are not in the quiz yet." and "Try again". With 3 words or fewer it names them. The same shows for the words left over when more than 50 need questions and the owner has no own AI key. |
| S3-AC11 | S3-3 | Under the title, S3 shows the level, topics, series and source. A source that is a web address is a link. Missing items are left out. |
| S3-AC12 | S3-3 | In edit mode the owner can change the title, description, level, topics, series, source and media link, with the same rules as on S2. "Done" saves them. |
| S3-AC13 | S3-4 | In edit mode the owner can change the summary, edit, add or delete grammar points, and change the study tips. "Done" saves them. No question becomes stale. The transcript cannot be edited. |
| S3-AC14 | S3-2, S3-7 | "Edit", "Share", "More", "Create quiz", "Try again" and the notice about words that need new questions show only to the lesson's owner. Everyone else sees "Start quiz" on a `READY` lesson and nothing else. |
| S3-AC15 | S3-5 | 🔊 says the word aloud in English with the browser's own speech. It costs no AI call. |
| S3-AC16 | S3-3, S3-4 | "Cancel" in edit mode leaves without saving the lesson info and notes, after "Discard your changes?" when something in them changed or a word form is open. "Cancel" waits while a word is being saved. Saved word changes stay, and their questions are made as after "Done". |
| S3-AC17 | S3-6 | A new lesson is private: only its owner can open it, and its "Share by link" switch is off. |
| S3-AC18 | S3-6 | Turning sharing on shows a link and "Copy link". "Copy link" copies it and shows "Copied" for 2 seconds. |
| S3-AC19 | S3-6, S3-7 | Turning sharing off makes the link stop working at once, for new and existing friends. Turning it on again makes a new link; the old one never works again. |
| S3-AC20 | S3-7 | A signed-in learner who opens a working share link lands on the lesson, and it appears in their list under "Shared with me". |
| S3-AC21 | S3-7 | A friend's answers, scores and mistake list on a shared lesson are their own. Neither the owner nor other friends ever see them, and the friend never sees theirs. |
| S3-AC22 | S3-7 | Opening a link that no longer works, or a lesson that is no longer shared, shows "This link no longer works" with "Go to dashboard". |
| S3-AC24 | S3-6, S3-7 | When sharing is turned off, a friend's answers on that lesson are kept, not deleted. When the friend opens the lesson again from a new link, their scores, statuses and mistakes on it come back as they were. |
| S3-AC23 | S3-2 | Making new questions after edits counts towards the owner's daily limit of 10, unless they have their own AI key. A call that fails, and "Create quiz" after the first quiz failed (S3-AC34), do not count. At the limit, S3 says so and offers "Add my key". When their own key stops working, S3 says that the key does not work, and the app does not pay instead. |
| S3-AC25 | S3-8 | Only the owner sees "Delete lesson", in the "More" menu and at the end of the "Lesson info" tab. The app asks first and says that it cannot be undone; saying no changes nothing. |
| S3-AC26 | S3-8 | A deleted lesson is gone from the lists, mistake lists, reviews and "Continue" of the owner and every friend, and its share link no longer works. |
| S3-AC27 | S3-8 | Deleting a lesson changes nobody's streak, chart, studied lessons or learned words, and does not give a free lesson back. |
| S3-AC28 | S3-8 | A lesson cannot be deleted while its first questions are being made. |
| S3-AC29 | S3-6, S3-7 | A lesson can be shared before its quiz is ready; a friend can read its notes meanwhile. |
| S3-AC30 | S3-7, S3-8 | A quiz or review that is open when sharing is turned off or the lesson is deleted can still be finished, and its answers are saved. A new quiz on that lesson cannot be started. |
| S3-AC32 | S3-2, S3-7 | A quiz or review that is on screen when the owner edits or deletes one of its words can still be finished, and its answers are saved. |
| S3-AC33 | S3-2 | A lesson never stays on "Creating quiz..." for more than 3 minutes: it becomes `READY` or `FAILED`. |
| S3-AC34 | S3-2 | Without an own AI key, "Create quiz" after a failed quiz works 10 times a day at most (by the learner's own clock), over all lessons together, whether it succeeds or fails. Pressing it after that makes no quiz: S3 says that they have tried too many times today and offers "Add my key". |
| S3-AC31 | S3-3 | A lesson made from a link shows a link that opens the exact page it came from, for the owner and for friends. |

### S4 - Quiz

**S4-1:** As a learner, I want to take a quiz on one lesson in the kind of questions I choose, and have my answers saved, so that I remember the words and can see how I did.

**S4-2:** As a learner, I want to see how I did when I finish a quiz run, and which words I got wrong, so that I know what to study again.

**The quiz starts as soon as S4 opens**, in Mixed (see "Kinds of questions" below), with no start button. During the quiz the learner sees a progress bar, a "Kind of questions" switch (Mixed, Multiple choice, Fill-in), a 💡 hint for each question, "Show mistakes" and "Restart".

**The learner can:**
- answer a question;
- go to the next question;
- change the kind of questions at any time, which starts a new run in that kind;
- show only the mistakes of this run;
- restart;
- go back to S3.

**After the last answer**, the end-of-quiz screen shows a big score (%), the right answers out of the total ("12 / 15"), and the words answered wrong, each with its meaning. It has four buttons: "Review" (S6), "Restart", "Show answers" and "Back to lesson" (S3). "Show answers" shows every question of the run again under the score, each marked right or wrong with the correct answer; pressed again, it hides them.

**Layout:** two columns.
- The left column holds the lesson title, then every question of the run, one card under another.
- The right column stays in view while scrolling. It holds the number answered ("3 of 10 answered") with the progress bar; a grid of numbered squares, one per question, marked not answered, right or wrong (pressing one scrolls to that question); the "Kind of questions" switch; "Show mistakes", "Restart" and "Back to lesson".
- On the end-of-quiz screen the score block (🏆, the %, "12 / 15 correct" and a short red-pen word) takes the top of the left column, then the buttons, then the words to study again. The red-pen word goes with the score: "Perfect!" at 100%, "Great work!" from 80%, "Good effort!" from 50%, "Keep going!" below 50%.
- On a phone the right column moves above the questions. Once it has scrolled away, a slim bar with the count ("4 of 10") and the progress bar stays at the top.

**Answers:** a right answer turns green with a tick, a wrong one red with a cross; a right answer has nothing written under it. The empty answer box of a typed question shows a small "Press Enter" sign until the learner types (not on a phone).

**Acceptance criteria:**

| # | Story | Criterion |
| --- | --- | --- |
| S4-AC1 | S4-1 | Opening S4 starts a run in Mixed straight away, except from the dashboard's "Continue", which goes on with the unfinished run (S5-AC6). Choosing another kind of questions, even halfway, starts a new run in that kind. Answers already given stay saved. |
| S4-AC2 | S4-1 | The questions are picked by the rules in "How questions are picked" below. |
| S4-AC3 | S4-1 | Multiple choice: tapping an option marks it straight away. Fill-in: the empty answer box shows letter boxes; the learner types the answer and presses Enter. |
| S4-AC4 | S4-1 | After an answer, the page scrolls to the next question by itself. |
| S4-AC5 | S4-1 | A wrong answer shows the correct answer and the example from the lesson. |
| S4-AC6 | S4-1 | Every answer is saved as an attempt, with its word and question type. Each question of a run counts once, even when its answer is sent again. |
| S4-AC7 | S4-1 | The progress bar shows how many questions have been answered. |
| S4-AC8 | S4-1 | "Show mistakes" shows only the questions of this run answered wrong. |
| S4-AC9 | S4-1 | "Restart" starts a new run in the same kind: the questions are picked again by the same rules, and the questions and their options are shuffled. |
| S4-AC10 | S4-1 | A new run never has stale questions. |
| S4-AC15 | S4-1 | Every run asks about every word of the lesson that has a question of the chosen kind that is not stale. A run has 30 questions, fewer when the words are too few to fill it, and more only when the lesson has over 30 words (then 1 for each word). |
| S4-AC11 | S4-2 | After the last answer of a run, the end-of-quiz screen shows the score as a percentage and as right answers out of the total. |
| S4-AC12 | S4-2 | It lists every word answered wrong in the run, once each, with its meaning. A run with no wrong answer shows no list. |
| S4-AC13 | S4-2 | "Restart" starts a new run in the same kind, and "Back to lesson" opens S3. "Review" opens S6 with "My mistakes" chosen, or "Everything I've studied" when the mistake list is empty. |
| S4-AC14 | S4-2 | "Show answers" shows every question of the run under the score, each with the answer given, marked right or wrong, and the correct answer. They cannot be answered again. Pressed again, it hides them. |

### S6 - Review

**S6-1:** As a learner, I want a quiz on the words I keep getting wrong, from every lesson, so that I fix my weak words without redoing whole lessons.

**S6-2:** As a learner, I want a quiz that mixes words from many lessons, so that I review what I have learned without asking an AI to build one for me.

**The learner chooses what to review**, then the kind of questions, and presses "Start":

| Choice | Words |
| --- | --- |
| My mistakes | The words on the learner's mistake list |
| Everything I've studied | Every word the learner has answered at least once |
| This week's lessons | The words of the lessons the learner answered questions in during the last 7 days |
| Pick lessons | The words of the lessons the learner ticks |

Only lessons the learner can still see count: their own, and lessons still shared with them.

S6 opens with "My mistakes" chosen, or "Everything I've studied" when the mistake list is empty. A choice with no words is faded; word counts are not shown, to keep the page calm. **Every run has 30 questions, and a "My mistakes" run 10**, so that a short mistake list does not ask each word many times. A run has fewer only when the chosen words have fewer questions. Questions are picked by "How questions are picked", "In a review". Then the run works like S4 (progress bar, hints, "Show mistakes", "Restart", the end-of-quiz screen), with these differences:
- the title is "Review", with what is reviewed and the number of questions under it ("My mistakes · 30 questions");
- each question card shows the name of the lesson its word comes from (on a wide screen at the right of the card's top line, on a phone on its own small line under it), and so does each word in "Words to study again";
- in the right column, "Change what to review" takes the place of "Back to lesson" and goes back to the choices, as they were;
- the end-of-quiz screen has no "Review" button, so "Restart" is its main button, and "Back to lesson" becomes "Back to dashboard".

A learner who has answered nothing yet sees, above the faded choices: "Answer a few questions in a lesson first. Your words will show up here."

**Layout:** the four choices as large cards in a 2 by 2 grid (one column on a phone), each with a picture and a short line under its name. Each card has an empty round ring on the right; the chosen card lifts a little with a deeper shadow and its ring fills blue. With "Pick lessons" chosen, the lessons appear under the cards as ruled rows, each with a tick box, the title, the series and the level; a long list scrolls inside its box. Under them, the same three-choice switch as on S4 (Mixed, Multiple choice, Fill-in), then "Start".

**Acceptance criteria:**

| # | Story | Criterion |
| --- | --- | --- |
| S6-AC1 | S6-1 | "My mistakes" uses the words on the learner's mistake list, from every lesson they can see. A word joins the list when the learner answers it wrong, in a lesson quiz or a review, and leaves it after 2 right answers in a row. |
| S6-AC2 | S6-2 | "Everything I've studied", "This week's lessons" and "Pick lessons" use the words in the table above. A choice with no words is faded and cannot be started; no word counts are shown. |
| S6-AC3 | S6-1, S6-2 | Every run has 30 questions, and a "My mistakes" run 10, or every fresh question of the chosen words when there are fewer. With as many words as the run has questions or more, each word gets 1 question; with fewer, words get more question types until the run is full. |
| S6-AC4 | S6-1, S6-2 | The kind of questions works as on S4: Mixed by default, changeable at any time, which starts a new run. |
| S6-AC5 | S6-1, S6-2 | Answers count for each word (mistake list, learned words) like any other answer. They do not change a lesson's "Last score" / "Completed" status and do not make a lesson studied. |
| S6-AC6 | S6-1 | Each learner has their own mistake list and history. |
| S6-AC7 | S6-2 | "Pick lessons" lists the `READY` lessons the learner can see, their own and those shared with them, and "Start" is faded until at least one is ticked. |
| S6-AC8 | S6-1, S6-2 | During a review each question shows the name of its word's lesson, and so does each word in "Words to study again". |
| S6-AC9 | S6-1, S6-2 | "Change what to review" goes back to the choices as they were (the choice, the ticked lessons and the kind). |
| S6-AC10 | S6-1, S6-2 | Words from a lesson that is no longer shared with the learner are left out of every choice, "My mistakes" included. They come back if the learner opens the lesson again from a new share link. |

### S8 - Settings

**S8-1:** As a learner who wants more than 2 new lessons a day, I want to add my own AI key, so that I can keep adding lessons and pay only for what I use.

**S8-2:** As a learner, I want to choose a light or dark look, so that the app is easy on my eyes.

**The learner sees** three blocks:

**AI key**
- Without a key: "Without a key you get 2 new lessons a day for free. With your own key there is no daily limit: you pay Anthropic for what you use.", a "Claude API key" field (faded in it: "Paste your key, e.g. sk-ant-...") with a "Test key" button, and "Make a key at console.anthropic.com. Test key checks it with Anthropic and saves it."
- "Test key" checks the key with Anthropic. If it works, the app saves it. If not, the field shows "This key did not work. Check that you copied all of it, then test it again." and nothing is saved.
- When the key cannot be checked, for example because Anthropic does not answer: "We could not check this key right now. Try again in a moment." Nothing is saved, and the key stays in the field.
- With a saved key: "You add lessons with your own key, with no daily limit. You pay Anthropic for what you use.", the key shown with only its start and end ("sk-ant-...a1F3"), a green "Works" tag, a "Remove" button, and "Saved encrypted, used only for your own lessons and quizzes. Remove it to go back to the 2 free lessons a day."
- With a saved key that has stopped working: a red "Does not work" tag instead of "Works", and "Anthropic refused this key the last time Notebee used it. It may be cancelled or out of credit. Check it at console.anthropic.com, or remove it and add a new one." The tag is "Works" again once the key has worked.

**Theme**: three choices, "Light", "Dark" and "Same as device" (the default). The choice is kept on that device and takes effect at once, on every screen, S7 included.

**Account**: "Signed in as kim@example.com with Google."

**Layout:** the three blocks one under another, as paper cards. On a phone they fill the width.

**Acceptance criteria:**

| # | Story | Criterion |
| --- | --- | --- |
| S8-AC1 | S8-1 | "Test key" checks the pasted key with Anthropic. A working key is saved and shown with only its start and end, with "Works" and "Remove". A key that does not work shows the error message and is not saved. |
| S8-AC2 | S8-1 | Once saved, the full key is never shown again or sent back to the browser. |
| S8-AC3 | S8-1 | With a saved key, adding lessons and making new questions use the learner's own key, with no daily limit. The key is never used for anyone else's lessons, not even when a friend studies a lesson shared by this learner (studying uses no AI). |
| S8-AC4 | S8-1 | "Remove" deletes the key. The learner is back on the free daily limit. |
| S8-AC5 | S8-2 | Choosing a theme changes every screen at once and is remembered on that device. "Same as device" follows the device's light or dark setting. |
| S8-AC6 | S8-1 | The Account block shows the email of the Google account the learner signed in with. |
| S8-AC7 | S8-1 | When Anthropic refused the saved key the last time the app used it, S8 says "Does not work" and what to do, until the key works again or is replaced. |

## 4. Quizzes

### Kinds of questions

|                | Multiple choice | Fill-in | Mixed |
| -------------- | --------------- | ------- | ----- |
| Types per word | 3, drawn from the 6 choice types: `MCQ_FILL`, `EN_TO_NATIVE`, `NATIVE_TO_EN_CHOICE`, `CONTEXT_MEANING`, `MCQ_SITUATION`, `MCQ_CORRECT_USAGE` | 2: `FILL_TYPING` and `NATIVE_TO_EN_TYPING` | 3: 2 choice types and 1 typing type for a new or missed word, 1 choice type and 2 typing types for a word going well |
| Answering      | Tap an option. It is marked straight away. | Type the answer and press Enter. The answer box shows letter boxes. | Each question works as its own kind |

The learner chooses how to be tested each time: typing suits a desk, tapping suits a phone held in one hand. Fill-in has 2 types per word because only 2 typing types exist.

**Type names:** each question card names its type in plain words, so a beginner knows what to do:

| Type | Shown as |
| --- | --- |
| `FILL_TYPING` | Fill the gap: type it |
| `NATIVE_TO_EN_TYPING` | Type the word |
| `MCQ_FILL` | Fill the gap |
| `EN_TO_NATIVE` | Word to meaning |
| `NATIVE_TO_EN_CHOICE` | Meaning to word |
| `CONTEXT_MEANING` | Meaning in context |
| `MCQ_SITUATION` | Which fits the situation? |
| `MCQ_CORRECT_USAGE` | Which sentence is right? |

**Letter boxes:** shown faded in the empty answer box, gone once the learner starts typing. One `_` per letter, with a wider gap between words; punctuation (hyphens, apostrophes, full stops, commas) is shown as it is, and no letter is given away. "fill a void" shows as `_ _ _ _   _   _ _ _ _`, "etc." as `_ _ _.`.

**Checking a typed answer:** it must be spelt right. Capitals, extra spaces and curly or straight apostrophes do not matter. The question's `answer` and any of its `acceptedAnswers` count as right. Pressing Enter in an empty box does nothing.

**Meaning to word** (`NATIVE_TO_EN_TYPING`, `NATIVE_TO_EN_CHOICE`): the card shows only the meaning in Vietnamese, and the English sentence with the gap moves into the 💡 hint, so the learner recalls the word from its meaning. A typed answer may also be the word as listed ("run late" for "running late"), since the learner may not have seen the sentence.

**The 💡 hint of a typed question:** the word type (for example "Noun phrase"; no word count, since the letter boxes show it), the meaning when the question does not already show it ("Nghĩa: ..."), and the first letter of each word ("Bắt đầu bằng: f... a... v..."). After a typed answer, the cursor moves into the next question's box if that question is typed too. After a tapped option it does not, so a phone keyboard does not pop up.

### How questions are picked

The same rules serve S4 and S6. In the code they are one pure function (no screen, no server: questions and history in, chosen questions out), written test first.

**From easy to hard.** Choosing the right word is easier than remembering it with nothing to look at, but remembering it is what makes it stay. So Mixed looks at how each word is going for this learner:
- **New or missed:** never answered, or the latest answer was wrong. It gets mostly choice questions.
- **Going well:** the latest answer was right. It gets mostly typed questions.

Multiple choice and Fill-in do not use this, because the learner has chosen how to answer.

#### In a lesson quiz (S4)

For each word, look only at its questions that are not stale and whose type belongs to the chosen kind. Sort the types in this order:
1. Types whose latest answer by this learner, for this word and type, was wrong.
2. Types never answered.
3. The type used least so far in this run, counted over the words already done, so that no type takes over the run.
4. Random.

This gives each word a short list of questions, in this order:
- Multiple choice: the first 3 choice types.
- Fill-in: both typing types, so 2 per word.
- Mixed, a new or missed word: the first 2 choice types, then the first typing type.
- Mixed, a word going well: the first typing type, the first choice type, then the other typing type.

**Every run asks about every word that has a question it can use. A run aims at 30 questions**, so how many each word gets depends on how many words the lesson has:
1. Give every word the first question on its list, even when that makes more than 30.
2. While the run has fewer than 30, give each word its second question, then its third. When only some words can get one more, missed words come first, then random.

| Lesson | A run in Mixed |
| --- | --- |
| 4 words | 12 questions, 3 for each word |
| 10 words | 30 questions, 3 for each word |
| 25 words | 30 questions: 1 for each word, and a second one for 5 of them |
| 50 words | 50 questions, 1 for each word |

In a long lesson a word is asked less often in one run, so the learner takes a few runs. "Restart" or "Start quiz" picks again from the stored questions, with no AI call: every word comes back, usually with another question type.

Go through the words in random order, so that rule 3 does not always favour the same words. Finally, shuffle all the questions together, keeping two questions about the same word at least 3 apart (at least 2 other questions between them), so the answer to one is not in view above the other. When the words are too few for that, keep them as far apart as possible. In Mixed, the typed question about a new or missed word comes after its choice questions.

This keeps runs short, makes each run different, and aims at what the learner got wrong, without full spaced repetition. Rules 1 and 2 read the learner's history by word and question type, which every attempt records, so the history survives when a word is edited and gets new questions.

#### In a review (S6)

1. Order the chosen words: words on the learner's mistake list first, then the words whose latest answer by the learner is the oldest, then random.
2. The run has 30 questions, or 10 for "My mistakes". With at least that many words, take that many words from the top and give each one question type, sorted by the rules above (1, 2, 3, then random) within the chosen kind. Fill-in uses either typing type. In Mixed, a new or missed word gets a choice question; of the words going well, about 2 in 3 get a typed question and the rest a choice question.
3. With fewer words, give every word its first type, then a second type to each word in the same order, and so on, until the run is full or the chosen kind has no more types for these words. In Mixed, a word's first 3 questions have the same mix as in a lesson quiz.
4. Shuffle as in a lesson quiz, with the same rules about two questions on the same word.

Words not seen for a long time come back on their own: this is the light version of spaced repetition.

## 5. Worked out by the frontend, not stored

The frontend works these out from the data each time. They are not saved anywhere:
- the letter boxes in a typing box (one `_` per letter);
- the number of words in a term;
- the word type label: the stored value shown as its English label ("Phrasal verb");
- the meaning hint;
- the list of speakers;
- whether a lesson is a dialogue or a reading (a dialogue if its segments have a speaker);
- which words are bold or highlighted in the summary and the transcript: every vocabulary term, ignoring capitals, where each word of the term may take a regular ending (-s, -es, -ed, -ing, with the usual spelling changes, such as "organising" or "stopped"). Irregular forms ("went" for "go") and phrasal verbs split by another word ("look it up") are not marked. The summary and transcript are stored as plain text.

## 6. Look and feel

The app looks like a school notebook in calm blue. The rules below keep every screen in that style; anything new should follow them.

- **Paper and desk.** The background is a light blue-grey desk; blocks are paper-coloured with rounded corners. The sidebar, the lesson list and the S7 picture are ruled paper with a red margin line.
- **Blue ballpoint** for buttons, progress bars, the current sidebar item and today in the chart.
- **Red pen only for marks:** the circled streak number, short handwritten praise, the size of the mistake list and wrong answers. The same red, in plain type rather than handwriting, has three other uses: error messages (with the button inside one), the buttons that delete something (with the bin on the "Delete this lesson?" card), and the paragraph numbers beside the transcript's margin line. Nothing else is red.
- **Highlighters.** Yellow on vocabulary in the transcript and in "Words to study again" (not in the vocabulary tables, where every row is a word; in the summary, vocabulary is bold only, so a short paragraph with many words stays calm). Light blue on grammar patterns. Both cover the whole word. The "Next up" card is paper like the other blocks, with a blue "Review" button.
- **Type.** Nunito for all text but the English a learner reads on S3, which is in Be Vietnam Pro. Itim (handwriting) only for red-pen marks. All three show Vietnamese accents. The AI key in S8 has a fixed-width font, so that similar letters are easy to tell apart. No serif fonts.
- **Pictures.** Fluent Emoji 3D (MIT licence): S6's choice cards, S7, the end-of-quiz screen, the S4 hint (a honey pot), the "Discard your changes?" card (a pencil) and the card of a broken page (the same pencil, cracked).
- **Cards over the page** (Share, Discard, Delete, Sign out): the page behind darkened by 30% and blurred slightly, no border, a soft two-layer shadow. In dark mode the card also has a thin line around it. The broken-page card, the "This link no longer works" card and the (i) card on the dashboard have the same shadow and line.
- **Fields.** A focused field shows a thin blue line only.
- **Touch screens.** Text in a field is at least 16 px, so iPhone Safari does not zoom in when it is tapped. Changes on hover show only with a mouse, so they do not stick after a tap. Small text buttons get a tap area about 44 px tall around them, with the same look. On a phone the S4 / S6 question squares are 40 px.
- **Light and dark.** Dark mode is the same notebook in warm pencil graphite: dark but never near black (the desk a dark warm grey, paper one step lighter, cream-white text), with the same blue, red pen and highlighters made lighter. In dark mode the highlighter under "bee" in the Notebee name is a full yellow stroke under the letters, not over them.
- **Motion.** Everything that moves stays still for people who turn off motion in their device settings.

A new design that adds content (not only a new look) is agreed and written into this page first.

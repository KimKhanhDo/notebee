# Notebee: what it is and why

Start here. This page explains what Notebee is, who it is for, what it does, how its parts fit together, and where the project is going. The other docs go into detail:

| Doc | Read it for |
|---|---|
| [screens.md](screens.md) | Every screen: what a person sees and can do, the rules each screen must pass, how quizzes pick questions, the look and feel |
| [glossary.md](glossary.md) | The app's own words ("quiz run", "mistake list", "share link"...) and what they mean |
| [api-contract.md](api-contract.md) | How the frontend and the backend talk: endpoints, data, who may see and change what |
| [ai-content.md](ai-content.md) | What the AI writes, the rules it follows, and how the app checks its work |
| [adr/](adr/) | Why the big, hard-to-reverse decisions were made |

Words in **bold** that name something in the app are explained in the [glossary](glossary.md).

## 1. The problem

Kim, who started this project, studies one English lesson every day: a podcast, a listening exercise, a video or a reading text, from sites such as BBC Learning English or Culips. For each lesson, the routine was to copy the transcript by hand, then ask an AI chat to write a study note (kept in Notion) and a quiz (a separate HTML file).

That works for one lesson, but it falls apart over weeks:
- notes, quizzes and results end up in different places;
- nothing remembers which words keep coming up wrong;
- there is no easy way to review old words from many lessons at once;
- a friend who wants to study the same lesson has to start from nothing.

## 2. What Notebee does

Notebee puts the whole routine in one app. Its main features are:

- **Paste a link, get a lesson.** One link becomes notes and a quiz in about a minute, with nothing to copy by hand. This is why someone tries Notebee.
- **The words you miss come back.** Notebee remembers every answer, from every lesson, and keeps bringing back the words you got wrong until you get them right. This is why someone stays: the longer you study, the better it knows which words you need. A quiz made in an AI chat does not remember any of this.

Everything else, such as sharing, settings and charts, supports these and stays simple. When time is short, the quality of the questions and of the reviews comes first.

From start to finish, it works like this:

1. **Paste a lesson's link and pick a level.** The app reads the page and, in one step, writes the **notes** (an English summary, the vocabulary in groups, grammar points, study tips) and a **question bank** for the quiz.
2. **Study in one place.** The lesson page has the audio or video player, the full transcript, the notes, and a 🔊 button that says each word aloud.
3. **Take quizzes.** Multiple choice, typed answers, or both. Every answer is saved.
4. **Review across lessons.** The app brings back the words you got wrong and the ones you have not seen for a while, from every lesson you studied.
5. **See your progress.** A dashboard shows your streak of study days, the words you have learned, and what to do next.
6. **Share a lesson with a friend** by sending a link. They study it with their own quizzes and scores; only you can change it.

A short example: Kim pastes the link of a 6 Minute English episode and picks "Medium". About a minute later the lesson page opens with the transcript, a summary, 12 words such as "fill a void" and "hear on the grapevine", and a quiz. Kim does the quiz on a laptop, gets "fill a void" wrong, and two days later it comes back in a review on a phone. Kim then sends the lesson's link to a friend, who studies it with their own results.

Notebee is for learning **English only**.

## 3. Who it is for

Vietnamese learners of English, at any level. Kim first, then Kim's friends, then anyone with a Google account.

Some learners like finding their own lessons; many would rather study a lesson someone else has already made. Both work: anyone can add lessons, and anyone can share them.

**Roles.** There are no accounts with special powers. Every person is a **learner**. The person who added a lesson is its **lesson owner**: only they can edit it, share it or stop sharing it. A **friend** who opens a shared lesson can study it but not change it.

**Private by default.** A new lesson is **private**: only its owner sees it. The owner can share it by link (see "Sharing" below). Whatever is shared, each person's quiz runs, answers, scores, mistake list and dashboard are theirs alone and never shown to anyone else.

**Language on screen.**
- Buttons, headings and menus are in English, with Australian spelling ("colour", "organise").
- Help for the learner is in Vietnamese, so a beginner can follow it: word meanings, 💡 hints, study tips, grammar explanations.
- Word types ("Noun", "Phrasal verb") are always in English, as in an English-English dictionary, so learners get used to them.

**Where it is used.** On a laptop and on a phone, and both must do everything. A typical day: a new lesson at a desk on the laptop (listening, reading the notes, typing answers), then a quick review on the phone, held in one hand, in a spare moment. The phone target is a modern iPhone (390 px wide or more).

**Voice.** Friendly and encouraging, like a coach: "Great job! 5 days in a row!". This applies to the English text on screen.

**Name.** Notebee: "notes", plus a busy bee, which goes with the yellow highlighter on vocabulary.

## 4. Features in detail

### Signing in

People sign in with Google. There is no separate sign-up: the first sign-in makes the account. Anyone with a Google account can join; there is no invite list ([ADR 0008](adr/0008-open-google-sign-up.md)). The sign-in page links to the privacy policy.

### Adding a lesson

The owner pastes the lesson's link and picks the level: Easy, Medium or Hard. The owner always chooses the level, never the AI, because it is their own judgement of the lesson. The app reads the page and fills in the title, description, series, source and media link, and picks topics from the owner's existing ones. Anything the owner typed in is kept as typed.

**Sources are always credited.** A lesson made from a link shows a link to the exact page it came from, not just to the site's home page. For example, a lesson from one 6 Minute English episode links to that episode, so anyone who studies it can go back to the original.

When the app cannot read the page, or there is no page, there are three other ways:
- paste the transcript;
- upload a PDF;
- type a word list (one word or phrase per line). The AI then writes the meanings and examples.

BBC Learning English is the first site the app is built for. Other sites are tried and usually work.

### Notes and quiz in one step

After "Create lesson" the AI makes the lesson in two calls, one straight after the other:

![How a lesson is made: the owner pastes a link, the app reads the page, AI call 1 writes the notes, the notes are checked, the lesson page opens, AI call 2 writes the questions, the questions are checked, and the lesson is READY. If the notes fail, no lesson is made; if the questions fail, the lesson is FAILED and Create quiz tries again.](images/how-a-lesson-is-made.drawio.svg)

The notes and the questions come from separate calls so that one word can get new questions on its own later ([ADR 0003](adr/0003-two-ai-calls.md)).

The summary is in English, so the learner practises English while reading it. The vocabulary holds every word at intermediate level or above, up to 50 in a free lesson. Every word the source lists in its own vocabulary box is kept. Vocabulary words are shown in bold in the summary and highlighted in the transcript.

### Fixing a lesson afterwards

The AI is good but not perfect, so the owner can fix anything at any time: the lesson info, the words, the summary, the grammar and the study tips. When a word changes, only that word gets new questions; the rest of the question bank stays. The transcript itself cannot be edited.

### Quizzes

A quiz on one lesson uses multiple choice, typed answers, or a mix; the learner chooses and can switch at any time. Questions are made once and stored, and each quiz draws from them and shuffles them, with no AI call ([ADR 0002](adr/0002-stored-question-bank.md)). This keeps quizzes instant and free. Each quiz asks about every word in the lesson, with about 30 questions, or one for each word in a lesson with more words than that. The app aims each quiz at what the learner got wrong before. At the end the learner sees their score and the words they got wrong.

### Reviews

A review is a 30-question quiz across lessons. The learner chooses what to review: their mistakes, everything they have studied, this week's lessons, or lessons they pick. Words on the mistake list come first, then the words not seen for the longest time.

### Dashboard

The home page shows the learner's streak of study days, how many lessons they have studied, how many words they have learned, their mistake list, the lesson they are halfway through, and a small chart of their answers this week.

### Lesson list

Every lesson the learner can see: their own and the ones shared with them. They can search by title, and filter by whose lessons ("Mine" or "Shared with me"), level, topic and series.

### Sharing

On a lesson they own, the owner presses "Share" and turns on "Share by link". They copy the link and send it however they like (chat, email). A friend who opens it signs in with Google and studies the lesson; from then on it is in their list under "Shared with me". The owner can turn sharing off at any time: the link stops working at once, and turning it on again makes a new link.

Lessons are shared one by one and only by link, so nothing is public and no one can browse other people's lessons ([ADR 0007](adr/0007-private-lessons-shared-by-link.md)).

### Deleting a lesson

The owner can delete a lesson they no longer want. The app asks first, because it cannot be undone. The lesson also disappears for every friend it was shared with, but nobody loses their streak or the lessons and words they have already learned.

### Paying for the AI

Making a lesson costs money (the AI call), and the app pays for it at first. Studying costs nothing, because questions are stored. To keep the cost safe:
- every learner gets **2 free lessons a day**, and can make new questions after editing words up to **10 times a day**. A lesson that fails or is cancelled is not counted, but the AI starts on at most 10 lessons a day for each learner, and "Create quiz" after a failed quiz works at most 10 times a day;
- the whole app has a monthly AI budget (about 20 US dollars). If it is used up, free lessons pause for everyone until the next month;
- a free lesson can hold up to **50,000 characters** of text (about 1 hour of speech) or a list of **50 words**. Very few lessons are longer. For one that is, the learner needs their own AI key;
- a learner who wants more can paste **their own AI key** in Settings. With it the daily limits and the budget do not apply, a lesson can be 10 times as long, and they pay the AI company directly for what they use.

The Add lesson page shows how many free lessons are left today. When none are left, it says so and offers "Add my key". Studying, quizzes and reviews always keep working.

Claude (by Anthropic) is the first AI the app supports, both for the app's own account and for learners' own keys. OpenAI, then Gemini, may follow later; the backend talks to every AI through one gateway, so adding one does not change the rest of the app ([ADR 0009](adr/0009-free-lessons-and-own-ai-key.md)).

### Settings

A Settings page holds the learner's AI key (paste, "Test key", "Remove"), the theme (Light, Dark, or Same as device), and which Google account they are signed in with.

### Works everywhere

Every screen works on a laptop and on a phone, in light and in dark mode.

## 5. How the parts fit together

The project has two parts in one repository: `frontend/` (what runs in the browser) and `backend/` (the server). The backend uses Node.js, TypeScript and PostgreSQL ([ADR 0010](adr/0010-node-typescript-postgresql-backend.md)). The two parts do not share code. They agree on a written **contract**: the list of requests the frontend can make and the data each one returns ([ADR 0004](adr/0004-contract-first-build-order.md)).

![How the parts fit: the frontend in the browser and the backend on the server both follow the API contract (docs/openapi.yaml) and exchange requests and data as JSON. A mock API stands in for the backend while building and testing. The backend uses the PostgreSQL database, the AI service (Claude, through one AI gateway), lesson pages and PDFs, and Google sign-in.](images/how-the-parts-fit.drawio.svg)

A few rules hold everything together:
- **The AI only writes content.** It returns data (JSON): notes, words, questions. The React app draws every screen, the quiz included ([ADR 0001](adr/0001-ai-makes-content-only.md)).
- **Only the backend calls the AI.** No AI key, the app's or a learner's, ever reaches the browser. A learner's own key is stored encrypted and never sent back in full.
- **The frontend never waits for the backend.** It runs against a mock of the contract, so screens can be built and tested first.
- **The backend is done when the frontend switches from the mock to the real server without changes.**
- **The contract changes only with Kim's approval.**

## 6. Where the project is

**Done:** a working prototype of the frontend. Every screen of the first version runs in the browser on made-up data, in its final look, in light and dark, on a laptop and a phone. Sharing, free lessons and own AI keys were then designed and approved as mock-ups.

**Next**, in this order:

| Stage | What happens | Done when |
|---|---|---|
| Docs | Rewrite the docs for the new plan (this one included) | Kim approves the full set |
| Project setup | Put the code on GitHub, with automatic checks on every change | Every change is checked and reviewed before it joins the main branch |
| Frontend clean-up | Move the styling to Tailwind ([ADR 0011](adr/0011-tailwind-for-styling.md)), split long components, tidy the folders. | Every screen looks the same as before, and the code passes strict lint rules |
| New screens | Settings, sharing, the new sign-in page and the free-lesson counter, on the mock | Every screen in [screens.md](screens.md) works on the mock |
| Backend | Database, the API, Google sign-in, sharing, then the app goes online | The frontend works against the real server without changes, and the app is online |
| AI | Reading pages and PDFs, the two AI calls, the checks on their output, free limits and own keys | A real BBC Learning English link becomes a READY lesson; a transcript and a PDF do too |
| Real use | Kim and friends use it every day for a few weeks; bugs are fixed | Notion and the AI-chat routine are no longer needed |

Each stage is cut into small pieces, each one a pull request. The pieces, with their status, are listed in [plans/roadmap.md](../plans/roadmap.md).

### Later

Agreed in principle, and described in detail when their turn comes:
- **AI helper on the lesson page:** a chat that answers questions about the lesson from its transcript, words and grammar, in Vietnamese with English examples. In a quiz it opens only after the current question is answered ("why was I wrong?"). Its daily message limit is decided then.
- **More AI services** for own keys: OpenAI, then Gemini.
- **Tap a word** in the summary or transcript to see its meaning.
- **A personal word notebook** (it may become another review choice).
- **Bigger charts** on the dashboard.
- **Change your own name** in Settings: the one in the greeting and in "Shared by".

## 7. Not planned

These come up often, and the answer is no, at least for now:
- Learning a language other than English. Native languages other than Vietnamese are possible later (the code does not assume Vietnamese) but not planned.
- Public lessons that anyone can browse or search. Lessons are shared one by one, by link.
- Letting a friend edit a lesson someone else owns, or copy it to edit.
- Each learner setting their own level or topics on someone else's lesson.
- Turning the source's own exercises (the quiz question in 6 Minute English, the questions in The Reading Room) into quiz questions. They are cut out when the page is read.
- A statistics page for each lesson (every past score, the most missed words).
- Full spaced repetition. Reviews use a light version: the words not seen for the longest time come back first.
- Searching for a word across all lessons.
- Turning audio into text.
- Editing the transcript. Reading mistakes are caught by the automatic checks instead.
- Merging or renaming topics.
- Writing sentences and getting AI feedback on them.
- Exporting a lesson to Markdown or PDF.
- A quiz that asks every stored question type for every word in one run.
- Deleting an account from inside the app.

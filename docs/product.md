# English app: product

Why the app exists, who it is for, what it does, how the parts fit together, the roadmap and what is out of scope. Read this first. Words in **bold** that name a thing in the app are defined in [glossary.md](glossary.md).

| Doc | Holds |
|---|---|
| [screens.md](screens.md) | Every screen with its user stories and acceptance criteria, the quiz rules, the build steps of the frontend phases |
| [api-contract.md](api-contract.md) | Endpoints, data model, who can see and change what |
| [ai-content.md](ai-content.md) | What the AI makes, its content rules, reading lesson pages and PDFs, the automatic checks on its output |
| [glossary.md](glossary.md) | The words the docs, the code and the screens use |
| [adr/](adr/) | Why the big, hard-to-reverse decisions were made |

## 1. Background

Every day Kim studies one English lesson: a podcast, listening exercise, video or reading text, from any source (BBC Learning English, Culips...). At first this meant downloading the transcript by hand and asking Claude for a Notion note and a separate HTML quiz file for every lesson. Today Kim opens the lesson page and asks Claude in the browser to read it and make the note and the quiz. Either way the notes, quizzes and results end up scattered, and nothing remembers which words Kim keeps getting wrong.

The app replaces the whole workflow, Notion included:
- Paste a lesson's link and choose its level; the app reads the page and makes the notes (summary, vocabulary, grammar, study tips) and the quiz in one go.
- Notes, transcript, media and quiz live in one app.
- Every answer is stored, so reviews bring back the words that need it, across all lessons, and progress shows on a dashboard.

The app is for learning **English only**. Other languages to learn are not planned.

## 2. Users

Vietnamese learners of English. Only Kim in the first version; friends later. Friends are Vietnamese learners of different levels, and most of them want ready lessons to study rather than finding their own.

There are two roles:
- **Learner** (everyone): reads lessons, listens, takes quizzes, reviews, sees their own dashboard. Chooses the kind of questions for each quiz.
- **Lesson owner** (only Kim for now): adds lessons, fixes their notes and words.

Kim is also the **admin**, who keeps the invite list.

Kim makes the lessons and friends study them: lessons are shared, while quiz runs, answers and scores belong to each person ([ADR 0005](adr/0005-shared-lessons-private-results.md)).

**Language:** buttons, headings and menus are in English with Australian spelling. Meanings, 💡 hints, study tips and grammar explanations are in Vietnamese, so a learner at any level can follow them. Word types ("Noun", "Phrasal verb") are in English everywhere, as in an English-English dictionary, so the learner gets used to them.

**Where it is used:** Kim studies on a laptop and on a phone, and splits the work between them: a new lesson (listening, reading the notes, a quiz with typed answers) at a desk on the laptop, and reviews on the phone in spare moments, held in one hand. Both must work fully; the phone is not a cut-down version.

**Voice:** friendly and encouraging, like a coach cheering the learner on, for example "Great job! 5 days in a row!". It applies to the English UI text: buttons, messages, the end-of-quiz screen.

**Name:** Notebee (notes, and a busy bee; it goes with the yellow highlighter on vocabulary). S7 and the top of the sidebar show it.

## 3. The product (first version)

1. **Sign in** with Google. Only people on the invite list can get in ([ADR 0006](adr/0006-google-sign-in-invite-only.md)).
2. **Dashboard** as the home page: study-day streak, lessons studied, words learned, words to review, the lesson in progress, answers per day this week. A sidebar leads to the lesson list, Review and Add lesson.
3. **Add a lesson from its link:** paste the lesson page's link and choose the level (Easy / Medium / Hard, chosen by the lesson owner, never by the AI, since the level is their own judgement). The app reads the page and fills in the title, description, series, source and media link, and suggests topics from the owner's existing ones. Start with BBC Learning English; other pages are tried.
4. **Other ways to add a lesson**, for a page the app cannot read: paste the transcript, upload a PDF, or enter just a word list (the AI fills in meanings and examples).
5. **Notes and quiz in one step.** The AI makes the notes: a one-line description (unless the owner wrote one), a summary in English, grouped vocabulary (every word in the source's own vocabulary list is kept), grammar, study tips, and the transcript split into segments. Straight after, it makes the questions, and the lesson is ready to study. The summary is in English so the learner practises English while reading it; the vocabulary is shown in bold wherever it appears in the summary and the transcript.
6. **Fix anything afterwards:** the owner edits the lesson info, words, summary, grammar and tips at any time; only the edited or new words get new questions.
7. **Lesson page** with the media player (YouTube or audio) at the top, the full transcript, the notes, and a 🔊 button that says each word aloud.
8. **Quiz** on one lesson: multiple choice, fill-in or mixed. Questions are made once and stored as a question bank; each quiz run draws from it with no AI call ([ADR 0002](adr/0002-stored-question-bank.md)). The run ends on a screen with the score and the words answered wrong.
9. **Review:** a 30-question quiz across lessons, on the learner's mistakes, everything they have studied, this week's lessons, or lessons they pick. Mistakes come first, then the words not seen for the longest time.
10. **Every answer is stored.**
11. **Lesson list:** filter by level, topic and series, search by title.
12. Works well on desktop and on mobile.

### How a lesson is made

```
[Add lesson] link + level             (other ways: paste / PDF / word list)
     │
     ▼
read the page (and its PDF) ──► (AI call 1) make NOTES + fill lesson info ──► automatic checks
     │                                      │
     │                                      └── fails ──► no lesson; S2 keeps the form,
     │                                                    suggests another way
     ▼
GENERATING_QUIZ: (AI call 2) make QUESTIONS for each word ──► automatic checks ──► READY
     │
     └── fails ──► FAILED (notes kept; "Create quiz" tries again)
     │
     ▼
[Study] listen / read, take the quiz, review ──► every answer stored
     │
     └── [Fix] owner edits a word ──► only that word gets new questions
```

Notes and questions come from two separate AI calls, but the second runs straight after the first: the owner fixes words afterwards instead of before ([ADR 0003](adr/0003-two-ai-calls.md)).

## 4. How the parts relate

One repo with `frontend/` and, from P4, `backend/`. The two are joined by a written contract, not by shared code ([ADR 0004](adr/0004-contract-first-build-order.md)):

```
   frontend/                                   backend/ (from P4)
   React screens + quiz UI                     storage, sign-in, AI calls,
            |                                  reading pages and PDFs
            |                                  (stack chosen in P4)
            |  consumes                                  |  implements
            +---------->  docs/api-contract.md  <--------+
                          types: frontend/src/types.ts
                                     ^
                                     |  checked by
                     mock API + tests (frontend/src/mocks)
                     mock checker (frontend/scripts/check-mocks.mjs)
```

- **The frontend never waits for the backend.** Until P4 it runs against a mock of the contract.
- **The backend builds against the contract.** It is done when the frontend switches from the mock to the real API without changes.
- **The AI only makes content (JSON); the app draws all quiz UI** ([ADR 0001](adr/0001-ai-makes-content-only.md)).
- **The AI is called only from the backend.** The API key never reaches the browser.
- **The contract changes only with Kim's approval**, with a dated entry in its change log.

## 5. Roadmap

This is the only roadmap. The steps inside a frontend phase are in [screens.md](screens.md), "Build order".

| Phase | Part | Content | Done when |
|---|---|---|---|
| P0 | All | Agree on the spec | Done (26/11) |
| P1 | Frontend | `types.ts` and three mock lessons: a dialogue, a reading, a lesson with no transcript | Done (25/11) |
| P2 | Frontend | S1-S4 on mock data, plain UI; multiple choice, then fill-in and mixed | Done (01/12) |
| P3 | Frontend | Build the rest of the first version on mock data with plain UI (add a lesson from its link, notes and quiz in one step, dashboard and sidebar, review, end-of-quiz screen, sign-in screen, pronunciation, edit buttons by permission); meanwhile choose the design; then apply it to every screen | Every screen of the first version works on mock data and matches the design on desktop and mobile |
| P4 | Backend | Choose the stack; data storage, the API serving it, Google sign-in with the invite list (no AI yet) | The frontend switches from the mock to the real API without changes, and only invited people can sign in |
| P5 | Backend | Reading lesson pages and PDFs, AI calls, automatic checks | A real BBC Learning English link becomes a READY lesson; a pasted transcript and a PDF do too |
| P6 | All | Kim uses it for real for 1-2 weeks; bug fixes | Notion and the browser-chat routine are no longer needed |

### After P6

In rough order, each agreed in principle and specified when its turn comes:
- **Sharing with friends:** invite links. Only the admin makes them; a friend opens one, signs in with Google and joins the invite list. Each lesson gets a "Share with friends" switch, off by default: since lessons are ready straight after they are made, the owner checks a lesson first and then shares it. Friends see only shared lessons.
- **AI assistant:** a chat on the lesson page that answers from that lesson's transcript, words and grammar. In a quiz it opens only after the current question is answered ("why was I wrong?"). It explains in Vietnamese with English examples, with a daily message limit per person, since Kim pays for the AI.
- **Friends add their own lessons:** each person owns theirs, the list shows "My lessons" and "Library", and there is a daily limit (for example one lesson a day).
- **Bigger dashboard charts.**
- **Tap a word** in the summary or transcript to see its meaning.
- **Personal word notebook** (may become another Review choice).
- **Open to everyone:** any Google account, a lesson link that works without signing in, and an app-wide AI spending limit.

## 6. Not planned

- Other languages to learn than English. Other native languages than Vietnamese are possible later (field names are neutral) but not planned.
- Each learner setting their own level or topics for someone else's lesson.
- The source's own exercises (the quiz question in 6 Minute English, the comprehension questions in The Reading Room) are cut out when a page or PDF is read; they do not become quiz questions.
- A statistics page for each lesson (every past score, its most missed words).
- Full spaced repetition. Review's "not seen for the longest time" order is the light version.
- Searching for a word across all lessons.
- Speech-to-text from audio.
- Editing the transcript (reading mistakes are caught by the automatic checks instead).
- Merging or renaming topics.
- Writing sentences for AI feedback.
- Export to Markdown or PDF.
- An "all variants" quiz (every stored question type for every word in one run).
- Copying the old HTML quiz's look: the design is chosen separately.

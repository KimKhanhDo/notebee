# Roadmap

What gets built, in what order, and how far it is. [product.md](../docs/product.md) explains why Notebee exists and gives the big picture; this page cuts that plan into small pieces. Each piece is one pull request that leaves the app working.

**Now:** the new screens are finished, still on the mock API, and the server can sign people in with Google. **Backend 3** is under way: adding, listing and opening lessons. Kim approved it as two pull requests. The pages in the lesson list are done, the server comes now.

| Status | Meaning |
|---|---|
| Done | On the main branch |
| Next | The one to start now |
| Waiting | Its turn has not come |
| Blocked | Cannot go on until Kim decides something |

The pieces are done from top to bottom. Later stages may still be cut differently once the earlier ones have taught us something.

## 1. Docs

**Finished when** Kim approves the full set.

| Piece | What it gives us | Status |
|---|---|---|
| Docs 1 | What the app is, every screen, and the glossary, rewritten for the new plan | Done |
| Docs 2 | The big decisions and their reasons ([docs/adr/](../docs/adr/)) | Done |
| Docs 3 | The API contract: [openapi.yaml](../docs/openapi.yaml) and [api-contract.md](../docs/api-contract.md) | Done |
| Docs 4 | The rules for what the AI writes ([ai-content.md](../docs/ai-content.md)) | Done |
| Docs 5 | Standards for the frontend and backend code | Done |
| Docs 6 | A README with screenshots and the steps to run the app, and up-to-date instructions for the AI agents | Done |

## 2. Project setup

**Finished when** every change is checked and reviewed before it joins the main branch.

| Piece | What it gives us | Status |
|---|---|---|
| Setup 0 | Sample lessons of our own. Two sample lessons in the mock hold the full text of BBC pages, which should not be published in a public repository. They are replaced by texts we write ourselves, the README pictures are taken again, and the BBC texts are removed from the git history too | Done |
| Setup 1 | The code on GitHub, in a public repository | Done |
| Setup 2 | Automatic checks on every pull request: formatting, lint, types, tests, build. A pull request that fails cannot be merged | Done |
| Setup 3 | An automatic code review on every pull request | Done |
| Setup 4 | The five agents (see "How a piece gets built" below), tried on one small piece | Done |

## 3. Frontend clean-up

The code changes and the look does not.

**Finished when** every screen looks the same as before, give or take a few pixels, and the code passes strict lint rules.

| Piece | What it gives us | Status |
|---|---|---|
| Clean-up 1 | Screenshot tests of every screen, light and dark, on a laptop and an iPhone. Removed again on 29/12: Kim does not mind a few pixels, and they took 11 minutes for each pull request | Done |
| Clean-up 2 | Tailwind set up with Notebee's colours, sizes and fonts, and the stricter lint rules | Done |
| Clean-up 3 | The parts every screen shares: sidebar, buttons, cards that open over the page | Done |
| Clean-up 4 | Sign in (S7) and Dashboard (S5) | Done |
| Clean-up 5 | Lessons (S1) | Done |
| Clean-up 6 | Add lesson (S2) | Done |
| Clean-up 7 | Lesson (S3), the largest: reading first, then editing, in two pull requests | Done |
| Axios and constants | Requests go through one small file built on axios, and fixed values that repeat (status codes, paths, limits) have one home | Done |
| Clean code rules | Clear rules for short, simple code with few comments ([general.md](../docs/standards/general.md)), which every review checks | Done |
| CSS in one place | The hand-written styling that stays (colours and sizes, ruled paper, highlighter, form controls) in `src/styles/`, not spread over the screens. The quiz and review styling followed in Clean-up 8 | Done |
| Read-through 1 | The frontend, except Quiz and Review, read against the clean code rules (done), then what is written twice gets one home: the "Could not load" block, counting words, closing on a press outside, moving between tabs with the arrow keys, icons and table styling. A lesson that cannot be loaded gets the same card as the dashboard | Done |
| Read-through 2 | Long files with several jobs split: the pages of Lessons, Add lesson and Sign in, the filter groups, the dashboard's chart, the layout in `routes.tsx`, and `lib/lesson.ts` and `api/client.ts`, which hold unrelated helpers | Done |
| Read-through 4 | The comments that are not needed removed, in the tests too. Quiz and Review follow in Clean-up 8 | Done |
| Clean-up 8 | Quiz (S4) and Review (S6), with their two largest components split and the clean code rules followed, in two pull requests: the quiz run, which S6 uses too, then the choices on S6 | Done |
| Clean-up 9 | The old CSS files removed, Tailwind's reset (Preflight) and lint for unknown Tailwind class names turned on, lint limits on how long a file and how complicated a function may get, and the folders tidied. In two pull requests: the reset and the class names (done), then the limits and the folders | Done |

Clean-up 4 to 8 move the styling to Tailwind and split long components on the way.

## 4. New screens

Everything the new plan adds, still on the mock API.

**Finished when** every screen in [screens.md](../docs/screens.md) works on the mock.

| Piece | What a learner can do afterwards | Status |
|---|---|---|
| Screens 1 | Sign in with any Google account, add lessons as anyone, and see only own and shared lessons. The mock API and the types follow the new contract, ready for the screens below. In two pull requests: the mock and the types split by subject, then the new contract | Done |
| Screens 2 | Take a quiz that asks about every word in the lesson and gets harder as words go well. "Learned words" follows its new meaning | Done |
| Screens 3 | Open Settings (S8): choose the theme, see the account, add and remove an own AI key | Done |
| Screens 4 | See on Add lesson (S2) how many free lessons are left, and what to do when a text, list or file is too long | Done |
| Screens 5 | Share a lesson by link and turn sharing off (S3), and tell own lessons from shared ones (S1). Open the page a lesson was made from, also when its source is a name (S3). Every card over the page gets the look agreed in [screens.md](../docs/screens.md), "Look and feel" | Done |
| Screens 6 | Open a friend's link: sign in, land on the lesson, or see that the link no longer works | Done |
| Screens 7 | Delete a lesson | Done |
| Screens 8 | Read a clear message when the daily limit for new questions or the monthly budget is used up, or an own AI key stops working. What was typed on Add lesson (S2) is still there after a visit to Settings | Done |
| Screens 9 | Read a clear message after 10 tries a day at a lesson or at "Create quiz", and make a lesson 10 times as long with an own AI key. No text can be longer than its limit, and new questions are made for 50 words at a time. The rules of 2/1/2027 that only the server carries out moved to Backend 2 to 5 | Done |

## 5. Backend

The server, following the contract. A stand-in plays the AI until the next stage, so everything else can be finished and tested first.

**Finished when** the frontend works against the real server without changes, and the app is online.

| Piece | What it gives us | Status |
|---|---|---|
| Backend 1 | A server and a database that start with one command, with their own automatic checks | Done |
| Backend 2 | Sign in with Google, and stay signed in until 30 days after the last use. A page that lists the finished endpoints, to try them by hand | Done |
| Backend 3 | Adding, listing and opening lessons. Nobody can see another person's private lesson. Links only with `http` or `https`, and a quiz not ready after 3 minutes fails. A lesson sent twice, for example after a lost connection, is made once. The number of free lessons left today. In two pull requests: pages in the lesson list, in the app and the contract (done), then the server | Next |
| Backend 4 | Editing and deleting a lesson and its words. A deleted word still counts as learned, and questions being made for a word that changes are thrown away | Waiting |
| Backend 5 | Quizzes: picking the questions, saving every answer, going on with an unfinished run. An open quiz can be finished after its lesson was edited, and an answer sent twice counts once | Waiting |
| Backend 6 | Reviews across lessons, and the dashboard numbers | Waiting |
| Backend 7 | Sharing by link | Waiting |
| Backend 8 | The frontend moved from the mock to the real server, with the main paths tested from end to end. Saving and removing an own AI key, which the stand-in for the AI accepts until AI 7 | Waiting |
| Deploy | The whole app online, updated after every merge. It comes last because nobody needs it online before then, and before the AI stage because two things can only be tried online: whether sites such as the BBC let our server read their pages, and whether the host allows a request as long as making a lesson | Waiting |

**Kim decides first:** Deploy needs a choice of where the app is hosted.

**After Deploy, before AI 1:** the small interface fixes Kim noticed while trying the app on 1/1/2027. Ask Kim for the list then.

## 6. AI

**Finished when** a real BBC Learning English link becomes a lesson with a quiz, and a transcript, a PDF and a word list do too.

| Piece | What it gives us | Status |
|---|---|---|
| AI 1 | Notes from a pasted transcript, with the automatic checks. Every AI call goes through one gateway that also records what it cost | Waiting |
| AI 2 | Questions for each word, with their checks | Waiting |
| AI 3 | Lessons from a word list | Waiting |
| AI 4 | Lessons from a link, starting with BBC Learning English | Waiting |
| AI 5 | Lessons from a PDF | Waiting |
| AI 6 | The limits: 2 free lessons, 10 tries for a lesson, 10 for "Create quiz" and 10 rounds of new questions a day, 50 words in one call, and the monthly budget | Waiting |
| AI 7 | Own AI keys, stored encrypted | Waiting |

After AI 2, Kim reads the questions of a few real lessons, and we measure how long a lesson takes to make and what it costs. The 3 minutes after which making a quiz counts as failed are checked then too. If wrong options are often poor, a second AI check is considered then.

## 7. Real use

**Finished when** Kim no longer needs Notion or the AI-chat routine.

| Piece | What it gives us | Status |
|---|---|---|
| Use 1 | A privacy policy, linked from the sign-in page, that says how to ask the admin to delete an account, and sign-up open to everyone. Only after AI 6, because the spending limits must work first | Waiting |
| Use 2 | A few weeks of daily use by Kim and friends, with the bugs they find fixed | Waiting |

What may come after that is in [product.md](../docs/product.md), "Later".

## How a piece gets built

From Setup 4 on, five AI agents do most of the work, each with one job:

| Agent | Job |
|---|---|
| Leader | Talks with Kim, picks the next piece, writes its plan, hands out the work and keeps this page up to date. Present in every session, not only for pieces |
| Plan reviewer | Looks for mistakes and gaps in the plan before any code is written |
| Test writer | Writes the tests first, and shows that they fail |
| Coder | Writes the code until the tests pass. It may not change the tests; if one is wrong, it says so |
| Code reviewer | Reviews every change before it is pushed. The review on GitHub looks again before the merge, with the same list ([review.md](../docs/standards/review.md)) |

No agent does another one's job: the leader writes no code, and the coder touches no tests or docs. A hook stops them when they try.

- **Merging:** a pull request is merged when all checks pass and the review finds nothing left to fix. After 2 or 3 rounds without success, the piece is marked Blocked and Kim is asked.
- **Kim's approval:** Kim approves the docs and this roadmap once. The frontend clean-up then needs no further approval, because the look stays the same. Every piece from "New screens" on is explained to Kim and approved before it starts.
- **The docs decide.** Agents do not change what the docs say. If something is missing or looks wrong, they stop and ask.

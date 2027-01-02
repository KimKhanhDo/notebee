# Notebee

A web app for Vietnamese learners of English. Paste the link of a lesson, such as a BBC Learning English episode, and Notebee turns it into notes and a quiz. It remembers every answer, and keeps bringing back the words you got wrong until you get them right.

![The dashboard: a quiz to continue, the study streak, the words to review next, and the answers of the last 7 days.](docs/images/screen-dashboard.png)

| The notes of a lesson | A quiz |
|---|---|
| ![The vocabulary of a lesson, in groups, each word with its meaning in Vietnamese and an example.](docs/images/screen-lesson.png) | ![A quiz with multiple choice questions and a panel showing the progress.](docs/images/screen-quiz.png) |

On a phone, in light and dark:

![The dashboard, a lesson's vocabulary, and a quiz in dark mode, on a phone.](docs/images/screen-phone.png)

## Why

Kim, who started this project, studies one English lesson a day. Each one meant copying the transcript by hand and asking an AI chat for a study note and a quiz. The notes, the quizzes and the results ended up in different places, and nothing remembered which words kept coming up wrong. Notebee does all of it in one app.

## What it does

- **Paste a link, get a lesson.** Notebee reads the page and writes a summary, the vocabulary in groups, grammar points and study tips. A transcript, a PDF or a list of words works too.
- **Quizzes on every lesson**, with multiple choice, typed answers, or both.
- **The words you miss come back.** Reviews bring together the words you got wrong and the ones you have not seen for a while, from all your lessons.
- **See your progress:** your streak of study days, the words you have learned, and what to do next.
- **Share a lesson with a friend** by sending a link. Their answers and scores stay their own, and so do yours.
- **Help in Vietnamese**, for word meanings, hints and grammar, so beginners can follow.

## Try it

You need [Node.js](https://nodejs.org) 24.

```sh
cd frontend
npm ci
npm run dev
```

Open http://localhost:5173 and press "Sign in with Google". This runs the app on sample lessons, so no Google account is needed. Then:

- open "A garden for all ages" and start its quiz;
- get a word wrong, and find it again on the dashboard and in "Review".

Reloading the page starts again from the beginning.

### The server

To run the server and its database, you need [Docker](https://www.docker.com). From the root of the project:

```sh
docker compose up --build
```

Open http://localhost:3000/health: `{"status":"ok"}` means that the server runs and reaches its database. Ctrl+C stops both, and the data stays.

http://localhost:3000/docs lists the finished endpoints: "Try it out", then "Execute", sends a real request. Most of them need you to sign in first, and that needs a Google client of your own:

1. In the [Google Cloud console](https://console.cloud.google.com), open "Google Auth Platform" and create a client of the type "Web application". Add `http://localhost` and `http://localhost:3000` to its authorised JavaScript origins. While the app is in testing, add your own address under "Audience", "Test users".
2. Copy `.env.example` to `.env` and fill in the client's id and secret.
3. Start the server again, and press "Sign in with Google" at the top of the page. Use Chrome or another browser built on it: Safari does not keep the sign-in cookie on `http://localhost`.

## How it works

![The frontend in the browser and the backend on the server both follow the API contract and exchange JSON. A mock API stands in for the backend while building and testing. The backend uses a PostgreSQL database, the AI service, lesson pages and PDFs, and Google sign-in.](docs/images/how-the-parts-fit.drawio.svg)

The frontend and the backend agree on a written [API contract](docs/openapi.yaml). The frontend runs on a mock of that contract, so every screen can be built and tested without the server.

The AI only writes content: notes, words and questions. Questions are made once, checked and stored, so taking a quiz is instant and costs nothing.

| Part | Built with |
|---|---|
| Frontend | React, TypeScript, Vite, React Router, TanStack Query |
| Frontend tests | Vitest, Testing Library, MSW |
| Backend | Node.js, TypeScript, Fastify, Zod, TypeORM, PostgreSQL, Docker |
| AI | Claude, by Anthropic |

## Checks

For the frontend, from `frontend/`:

```sh
npm run lint
npm run format:check
npm test
npm run build
```

For the server, see [Backend standards](docs/standards/backend.md#before-a-pull-request).

## Read more

| Doc | What it tells you |
|---|---|
| [Product](docs/product.md) | What Notebee does, who it is for, and what is not planned. Start here |
| [Screens](docs/screens.md) | What each screen shows and the rules it must pass |
| [Glossary](docs/glossary.md) | The app's own words, such as "quiz run" and "mistake list" |
| [API contract](docs/api-contract.md) | What the frontend can ask the server for, and who may see what |
| [AI content](docs/ai-content.md) | What the AI writes, and how its work is checked |
| [Decisions](docs/adr/) | Why the big choices were made |
| [Standards](docs/standards/general.md) | How code, tests and commits are written |
| [Roadmap](plans/roadmap.md) | What gets built, in what order |

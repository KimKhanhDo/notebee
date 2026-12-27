# English app

A web app for Vietnamese learners of English. Paste a lesson's link (or its transcript, a PDF, or just a word list) and the app makes the notes (summary, vocabulary, grammar, study tips) and a stored question bank, then runs quizzes, remembers every answer and brings back, across all lessons, the words you need to review.

It replaces a daily routine of asking an AI for a new note and quiz for every lesson, with the notes in Notion and the results nowhere.

## Status

The four main screens run in the browser on mock data. Adding a lesson from its link, the design, the dashboard, review and sign-in come next, then the backend with the AI. See the roadmap in [docs/product.md](docs/product.md#5-roadmap).

## Run it

Needs Node.js. From `frontend/`:

```sh
npm install
npm run dev     # http://localhost:5173, on mock data
npm test
```

## Docs

| Doc | Holds |
|---|---|
| [docs/product.md](docs/product.md) | Why the app exists, users, features, roadmap. Start here |
| [docs/screens.md](docs/screens.md) | Every screen with its user stories and acceptance criteria, the quiz rules |
| [docs/glossary.md](docs/glossary.md) | The words the app and the docs use |
| [docs/adr/](docs/adr/) | Why the big decisions were made |
| [frontend/CLAUDE.md](frontend/CLAUDE.md) | How the frontend code is organised |

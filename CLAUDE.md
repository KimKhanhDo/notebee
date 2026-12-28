# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project goal

A web app that replaces Kim's daily English-study workflow (hand-copied transcripts, a Notion note and a separate HTML quiz per lesson). A lesson owner pastes a lesson's link (or a transcript, a PDF, or just a word list); the app makes notes (English summary, grouped vocabulary, grammar, study tips) and a stored question bank in one step, then runs quizzes, records every answer and runs reviews across lessons. For Vietnamese learners of English; only Kim in the first version, friends later. English is the only language learned.

## Docs

Read the doc for the task before building. What a doc says is agreed: build it as written. If a doc looks wrong or something is missing, stop and ask Kim. Each fact lives in one doc; the others link to it.

| Read | For |
|---|---|
| [docs/product.md](docs/product.md) | Why the app exists, users and roles, features, how frontend and backend relate, the roadmap, what is not planned. Read first |
| [docs/screens.md](docs/screens.md) | Every screen with its user stories and acceptance criteria, kinds of questions, question selection, frontend build order |
| [docs/glossary.md](docs/glossary.md) | The words to use in docs, code, tests and UI |
| [docs/api-contract.md](docs/api-contract.md) | Endpoints, data model, who sees and changes what, agreed changes not built yet (draft until P4) |
| [docs/ai-content.md](docs/ai-content.md) | AI calls, content rules, PDF handling, automatic checks on AI output (draft until P5) |
| [docs/adr/](docs/adr/) | Why the big, hard-to-reverse decisions were made. Docs may link to them |

`docs/decisions.md` is local only (git-ignored): the board where Kim and Claude discuss what is still open. Once a decision is agreed, write it into the right doc (and an ADR if it is hard to reverse), then remove it from the board. Docs, code and commits never link to decisions.md or cite its numbers.

`docs/api-contract.md` and `docs/ai-content.md` are listed in `.git/info/exclude` until Kim has reviewed them; never commit them before that.

## Current state

P3 is done (26/12/2026): every screen of the first version works on mock data, in the notebook design, light and dark, on desktop and on a phone. Next is P4, the backend: Kim reviews [docs/api-contract.md](docs/api-contract.md) first. See [docs/product.md](docs/product.md), "Roadmap" for the phases and [docs/screens.md](docs/screens.md), "Build order" for what each frontend step did.

[frontend/CLAUDE.md](frontend/CLAUDE.md) holds the frontend's stack, folder layout, data fetching, tests, mock API and commands. Read it before changing anything in `frontend/`.

## Key rules that span files

- The AI only produces JSON content; React renders all quiz UI. Questions are a stored bank, never generated per run.
- `stale` questions are hidden from quizzes; leaving edit mode calls `POST /api/lessons/{id}/quiz/generate` for edited or new words only.
- Lessons are shared, results are private: never mix one learner's answers, scores or mistake list into another's.
- Letter boxes, word counts, part-of-speech labels, speaker list and dialogue-vs-reading are computed by the frontend, not stored (screens.md, "Worked out by the frontend, not stored").
- Field names stay neutral about the native language (`meaning`, `NATIVE_TO_EN_*`) even though only Vietnamese is supported.
- Question selection (screens.md, "How questions are picked") is a pure function. Write its tests first (Vitest), then the implementation.

## Conventions

- All code, comments and docs in English. UI chrome (buttons, headings, menus) in English.
- Learner-facing help is in the native language (Vietnamese): vocabulary meanings, 💡 hints
  (e.g. "Phrasal verb · 3 từ"), study tips, grammar explanations. Word types are the exception:
  always in English ("Noun", "Phrasal verb"), as in an English-English dictionary.
  `prompt` fields must contain no Vietnamese.
- Australian spelling (colour, organise, centre, behaviour, mum...).
- No em dashes anywhere; use a hyphen, comma or colon instead.

## Git

- Work on each issue in its own branch, named `issue-<number>-<short-name>` (e.g. `issue-3-answer-history`), never directly on `main`.
- Commit after each finished step. Every commit message and pull request title follows [docs/standards/general.md](docs/standards/general.md), "Commits".
- Never push without asking Kim first.
- When the issue is done, open a pull request; ask Kim before merging it into `main`.

## Agent skills

### Issue tracker

Issues are tracked in GitHub Issues (KimKhanhDo/english-app) through the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

The default five labels: needs-triage, needs-info, ready-for-agent, ready-for-human, wontfix. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: the glossary is `docs/glossary.md`, decisions are in `docs/adr/`. See `docs/agents/domain.md`.

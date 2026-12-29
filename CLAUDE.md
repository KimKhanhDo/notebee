# CLAUDE.md

Guidance for Claude Code (claude.ai/code) in this repository.

Notebee is a web app for Vietnamese learners of English. A learner pastes a lesson's link; the app makes notes and a stored question bank, runs quizzes, remembers every answer and brings back the words they miss. Anyone with a Google account can join. English is the only language learned.

## Where the work is

[plans/roadmap.md](plans/roadmap.md) says what is done and which piece is next. [docs/log.md](docs/log.md) says how the last session ended. Read both before starting a piece. When a piece is finished, update its status and the "Now" line in the roadmap, and add an entry to the log.

## Docs

Read the doc for the task before building. What a doc says is agreed: build it as written. If a doc looks wrong or something is missing, stop and ask Kim. Each fact lives in one doc; the others link to it.

| Read | For |
|---|---|
| [docs/product.md](docs/product.md) | Why the app exists, who it is for, features, how the parts fit, what is not planned. Read first |
| [docs/screens.md](docs/screens.md) | Every screen with its user stories and acceptance criteria, how questions are picked, look and feel |
| [docs/glossary.md](docs/glossary.md) | The words to use in docs, code, tests and UI |
| [docs/openapi.yaml](docs/openapi.yaml) | Every request, field and error. Wins when it and api-contract.md disagree |
| [docs/api-contract.md](docs/api-contract.md) | The rules behind the requests: who sees and changes what, limits, sharing, deleting |
| [docs/ai-content.md](docs/ai-content.md) | AI calls, content rules, reading pages and PDFs, automatic checks on AI output |
| [docs/adr/](docs/adr/) | Why the big, hard-to-reverse decisions were made |
| [docs/standards/general.md](docs/standards/general.md) | Code, tests, secrets, pull requests, commits. Read before any code change or commit |
| [docs/standards/review.md](docs/standards/review.md) | What a code review reports and leaves out |
| [docs/standards/frontend.md](docs/standards/frontend.md), [frontend/CLAUDE.md](frontend/CLAUDE.md) | Before changing `frontend/` |
| [docs/standards/backend.md](docs/standards/backend.md) | Before changing `backend/` (not there yet) |

`docs/decisions.md` is local only (git-ignored): the board where Kim and Claude discuss what is still open. Once a decision is agreed, write it into the right doc (and an ADR if it is hard to reverse), then remove it from the board. Docs, code and commits never link to decisions.md or cite its numbers.

## Key rules that span files

- The AI only produces JSON content; React renders all quiz UI. Questions are a stored bank, never generated per run.
- `stale` questions are hidden from quizzes; leaving edit mode makes new questions for edited or new words only.
- Lessons are private until the owner shares them by link. Results are always private: never mix one learner's answers, scores or mistake list into another's.
- Some things are worked out by the frontend, not stored: screens.md, "Worked out by the frontend, not stored".
- Field names stay neutral about the native language (`meaning`, `NATIVE_TO_EN_*`) even though only Vietnamese is supported.

## Language

- All code, comments, docs and GitHub content in English. UI chrome (buttons, headings, menus) in English.
- Learner-facing help is in the native language (Vietnamese): vocabulary meanings, 💡 hints (e.g. "Phrasal verb · 3 từ"), study tips, grammar explanations. Word types are the exception: always in English ("Noun", "Phrasal verb"), as in an English-English dictionary. `prompt` fields must contain no Vietnamese.
- Australian spelling (colour, organise, centre, behaviour, mum...).
- No em dashes anywhere; use a hyphen, comma or colon instead.

## Git

- Commit after each finished step, following [docs/standards/general.md](docs/standards/general.md), "Commits".
- One roadmap piece, one branch, one pull request, never directly on `main`.
- Push, open the pull request and squash-merge without asking Kim, once every check passes and the review finds nothing left to fix. If that does not work after 2 or 3 rounds, stop and ask. Never push to `main` directly, force push to it, or loosen the rule that protects it.
- What Kim approves before the work starts stays the same: see the roadmap's "How a piece gets built".

## Agents

Five roles, one job each. Nobody does another role's job, and a hook ([roles.mjs](.claude/hooks/roles.mjs)) stops the ones who try.

| Role | Its one job | May change |
|---|---|---|
| Leader | Talks with Kim, plans, hands out work, decides, uses git | Docs, plans, `.claude/` except the code of the hooks |
| `plan-reviewer` | Finds gaps in a plan | Nothing |
| `test-writer` | Writes tests that fail until the behaviour is there | Tests, screenshot scenes |
| `coder` | Writes the code that makes them pass | Everything else |
| `code-reviewer` | Finds what must be fixed in a finished change | Nothing |

- **The leader is the main conversation**, in every session on Kim's computer. The leader's instructions are in [.claude/leader.md](.claude/leader.md), loaded when a session starts. The review on GitHub is a code reviewer, not a leader.
- **If you were started as one of the agents**, you are not the leader: do only the job in your own file, and give your answer to the leader, in English.

For the leader only, together with "Where the work is" and "Git" above:

- Build every roadmap piece with the `build-piece` skill. The last gate is the review on GitHub ([review.yml](.github/workflows/review.yml)).
- One job, one session. Start with the `pick-up` skill. When the job is finished, or the context is about half full, move to a new session with the `hand-over` skill.

## Agent skills

- Issues: GitHub Issues, through the `gh` CLI. See [docs/agents/issue-tracker.md](docs/agents/issue-tracker.md).
- Triage labels: needs-triage, needs-info, ready-for-agent, ready-for-human, wontfix. See [docs/agents/triage-labels.md](docs/agents/triage-labels.md).
- Domain docs: single-context, the glossary is `docs/glossary.md`, decisions are in `docs/adr/`. See [docs/agents/domain.md](docs/agents/domain.md).

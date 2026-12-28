# Domain Docs

How the engineering skills should consume this repo's domain documentation when exploring the codebase.

## Before exploring, read these

- **`docs/product.md`**: why the app exists, users and roles, features, what is not planned.
- **`docs/glossary.md`**: the domain glossary (this repo's equivalent of `CONTEXT.md`).
- **`docs/screens.md`**: the screens, user stories, acceptance criteria and quiz rules.
- **`docs/openapi.yaml`** and **`docs/api-contract.md`**: every request and field, and the rules behind them.
- **`docs/ai-content.md`**: AI calls, content rules, PDF handling, automatic checks.
- **`docs/adr/`**: the reasons for hard-to-reverse decisions.
- **`docs/standards/`**: how code, tests, commits and pull requests are written.
- **`plans/roadmap.md`**: the pieces of work, in order, with their status.

This is a single-context repo: one glossary and one set of ADRs for the frontend and the backend.

## Use the glossary's vocabulary

When your output names a domain concept (in an issue title, a refactor proposal, a hypothesis, a test name), use the term as defined in `docs/glossary.md`. Don't drift to the synonyms it lists under _Avoid_.

If the concept you need isn't in the glossary yet, that's a signal: either you're inventing language the project doesn't use (reconsider) or there's a real gap (note it for Kim).

## Flag conflicts with the docs

What the docs say is agreed. Never override it silently. If your output contradicts a doc or an ADR, surface it explicitly and ask Kim before acting, as CLAUDE.md requires:

> _Contradicts screens.md, "S3 - Lesson detail" (only edited or new words get new questions), but worth reopening because…_

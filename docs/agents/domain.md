# Domain Docs

How the engineering skills should consume this repo's domain documentation when exploring the codebase.

## Before exploring, read these

- **`docs/product.md`**: why the app exists, users and roles, product scope, roadmap.
- **`docs/glossary.md`**: the domain glossary (this repo's equivalent of `CONTEXT.md`).
- **`docs/screens.md`**: the screens, user stories, acceptance criteria and quiz rules.
- **`docs/api-contract.md`**: endpoints, the data model, who sees and changes what.
- **`docs/ai-content.md`**: AI calls, content rules, PDF handling, automatic checks.
- **`docs/adr/`**: the reasons for hard-to-reverse decisions.

## File structure

Single-context repo:

```
/
├── README.md
├── docs/
│   ├── product.md        ← why, users, features, roadmap, not planned
│   ├── screens.md        ← screens, user stories, quiz rules, frontend build order
│   ├── glossary.md       ← domain glossary
│   ├── api-contract.md   ← endpoints, data model, ownership, change log
│   ├── ai-content.md     ← AI calls, content rules, PDF, automatic checks
│   └── adr/              ← one file per hard-to-reverse decision
└── frontend/
```

## Use the glossary's vocabulary

When your output names a domain concept (in an issue title, a refactor proposal, a hypothesis, a test name), use the term as defined in `docs/glossary.md`. Don't drift to the synonyms it lists under _Avoid_.

If the concept you need isn't in the glossary yet, that's a signal: either you're inventing language the project doesn't use (reconsider) or there's a real gap (note it for Kim).

## Flag conflicts with the docs

What the docs say is agreed. Never override it silently. If your output contradicts a doc or an ADR, surface it explicitly and ask Kim before acting, as CLAUDE.md requires:

> _Contradicts screens.md, "S3 - Lesson detail" (only edited or new words get new questions), but worth reopening because…_

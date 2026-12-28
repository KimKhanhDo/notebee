# General standards

Rules for the whole project, frontend and backend.

## Commits

Every commit follows [Conventional Commits](https://www.conventionalcommits.org), so the history reads as a list of what changed and why.

```
type(scope): what this commit does

Why the change was needed, when the first line does not make it clear.

Closes #12
```

For example:

```
feat(frontend): add the Settings page
fix(frontend): keep the typed answer when the phone rotates
docs: record the decision to use PostgreSQL
```

**Type**, always one of these:

| Type | For |
|---|---|
| `feat` | Something new that a learner can see or do, or a new endpoint |
| `fix` | A bug fix |
| `refactor` | Code changed, behaviour and look the same |
| `test` | Only tests added or changed |
| `docs` | Only docs changed |
| `ci` | The automatic checks on GitHub |
| `chore` | Everything else: packages, tools, settings |

**Scope** is `frontend` or `backend`. Leave it out when the change covers both or neither.

**First line:**
- starts with a verb, as an instruction: "add", not "added" or "adds";
- starts in lower case, except for names, and has no full stop;
- is 72 characters or fewer, type and scope included.

**Body**, only when it helps: say why, not how. The code already shows how.

**One commit, one change.** If the first line needs "and", it is probably two commits. The tests and docs for a change go in the same commit as the change.

**A change that breaks the API contract** has `!` before the colon, for example `feat(backend)!: rename the lesson status field`, and the body says what has to be updated.

**Pull requests** are squash-merged: each becomes one commit on `main`, and its title becomes that commit's first line. So the title follows the same rules.

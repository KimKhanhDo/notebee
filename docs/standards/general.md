# General standards

Rules for the whole project. Each side adds its own: [frontend.md](frontend.md) and [backend.md](backend.md).

What a tool can check, a tool checks: formatting, lint and types are settled by their settings files, not in reviews. These pages hold what a tool cannot decide.

## Words and language

- **Names come from the [glossary](../glossary.md).** A quiz run is a "quiz run" in the docs, on screen and in tests; the glossary gives its name in code (`QuizSession`). One idea, one name.
- **English everywhere** in code, comments, docs and tests, with Australian spelling ("colour", "organise"). What learners read in Vietnamese is listed in [product.md](../product.md).
- **No em dashes.** Use a comma, a colon or a hyphen.

## Code

Write the simplest code that does the job, so that someone new can read it from top to bottom and follow.

- **Say what it does in the name.** `wordsToStudyAgain` needs no comment, `list2` does.
- **One job each**, for a file, a function and a component. If saying what it does needs an "and", or a file needs headings to find your way around, split it.
- **Rules live in plain functions.** Anything that decides something, such as which questions to ask or whether a word is learned, is a function that takes data and returns data. It does not touch the screen, the network, the database or the clock; the current time and any randomness are passed in. That makes it easy to test.
- **Keep functions short, and leave early.** Deal with the special cases first and return, so the main path is not buried inside `if` in `if`.
- **Say each thing once.** On the second use, move shared code to one place. Share it only when it is the same idea and would change for the same reason: two lines that happen to look alike can stay apart.
- **Build only what is needed now.** No option, setting or extra layer for a need nobody has yet, and none just to follow a pattern. A function that only passes its arguments on to another one can go, except between the three layers of the [backend](backend.md), which are always there.
- **No `any`, and no `as` to silence an error.** Data from outside the app (a request, the AI, a web page) is `unknown` until it has been checked.
- **Never hide an error.** Handle it where something useful can be done, or let it go up. An empty `catch` needs a comment saying why it is safe.
- **A new package needs a reason** in the pull request: what it does that a few lines of our own could not.

## Comments

Most code needs none. Before writing one, try a better name or a smaller function.

**Write one** only for what the code cannot say:

- a way around a bug in a browser or a package, with the reason;
- a choice that looks wrong but is on purpose, so that nobody "fixes" it;
- a few words on a value whose name and type cannot say what it is, such as its unit or what a test value stands for.

```ts
// Safari zooms in on a field with smaller text.

const MAX_DESCRIPTION = 150; // characters
```

**Leave out:**

- an introduction at the top of a file;
- what the next line does, in other words;
- headings that divide a file into parts: split the file instead;
- history and plans: what the code used to do, the piece it came from, what a later stage will change. Git and the roadmap hold those;
- what the docs already explain. Where a rule from the docs makes the code look odd, name the section and stop there.

This holds for tests, styling, settings and scripts too.

## Tests

- **A change in behaviour comes with a test**, written first. See it fail for the right reason, then write the code. A bug fix starts with a test that shows the bug.
- **Only tests that earn their place.** Every test of a side runs again on every pull request that can affect that side. Before writing one, name the mistake it would catch that no other test catches; if there is none, leave it out. One clear example of a rule is enough, plus the edges where it usually breaks.
- **Test what a person or a caller can see**, not how the code does it. A test should survive a tidy-up of the code inside.
- **The name tells the story:** "keeps the typed answer when sharing is turned off", not "test submit 2". When a test covers an acceptance criterion in [screens.md](../screens.md), its name ends with the number: "(S3-AC20)".
- **Same result every time:** no real network, no real AI, no real clock, no unseeded randomness.
- **Never weaken a test to make it pass.** If the test is wrong, fix it on purpose and say so in the pull request.

## Secrets and private data

- Keys and passwords live in environment variables, never in the code or in git. `.env.example` lists the names without the values.
- Never write an AI key, a session cookie, a share token, an email address or a learner's answers to a log.

## Pull requests

- **One piece of the [roadmap](../../plans/roadmap.md), one pull request.** If it is too big to read in one sitting, split it.
- The description is short enough to read in a minute, about 120 words, in everyday words:
  - **What changes**, first for the learner. If nothing does, say so in one line.
  - **How it was checked**, in one or two lines.
  - **Good to know**, only for something the reader must decide or watch out for.
  - A before and after picture when the screen changes.
- How the code works belongs in the code and the docs, not in the description. Findings and replies have a shape of their own: [review.md](review.md), "How to write a finding".
- Claude reviews every change before the push, and every pull request again on GitHub, against the same list: [review.md](review.md). Fix each finding, or reply to it with the reason it is not a problem, then push or run the review again.
- **A new check must be worth the wait.** The checks of a side, quick ones too, run only when the change can affect that side. Only the links in the docs are checked on every pull request.
- Every check passes before merging. A check is never switched off to get a pull request through.
- When behaviour changes, the doc that describes it changes in the same pull request. What the docs say was agreed with Kim, so ask before changing a rule.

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

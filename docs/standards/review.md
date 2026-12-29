# What a code review looks for

Every change is reviewed twice against this list: by the `code-reviewer` agent before the push, and by the `Code review` check on GitHub before the merge. The change is measured against the docs and the code around it, not against anyone's memory.

## Report

Only what must be fixed before merging:

- **A bug.** Say which input or action goes wrong, and how.
- **A security hole**, or private data that could leak: a key, an email address, one learner's answers shown to another.
- **Behaviour that goes against a doc** in `docs/`, or a doc that the change made untrue.
- **A broken rule** from the [standards](general.md) of the side that changed.
- **A gap in the tests:** a change in behaviour without a test, a test made weaker, or code that only exists to satisfy a test.
- **Work the piece did not ask for**, when it makes the change harder to review or riskier.

## Leave out

- Taste, and ideas that would only be nicer.
- Problems that were there before the change.
- Anything the automatic checks cover: formatting, lint, types, tests, build, screenshots.

## Before reporting a finding

Follow it through the code: name the line, the case that goes wrong and what happens then. Drop a finding that cannot be shown this way. Finding nothing is a good result.

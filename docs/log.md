# Work log

How each working session ended, newest first, so the next one can pick up from there. The [roadmap](../plans/roadmap.md) holds the plan and the status of each piece; this page holds what it cannot: what was left half-done, what was learned, and what is waiting for an answer.

Each entry is a few lines: **Done**, **Next**, and **Waiting for Kim** when something is.

## 28/12/2026

- **Done:** Docs 5, the standards. Oxlint stays, because ESLint's TypeScript plugin does not support TypeScript 7 yet. Docs 6, the README and the instructions for AI agents.
- **Done:** the full set of docs is approved. Setup 0: the two sample lessons with BBC texts are replaced by our own ("A garden for all ages" and "Faces in everyday things"), and every commit was rewritten without them, so commit ids from before today no longer match.
- **Decided:** a lesson made from a link always links to the exact page it came from, in a `link` field of its own.
- **Done:** Setup 1, the code is public at [KimKhanhDo/notebee](https://github.com/KimKhanhDo/notebee). Setup 2, the automatic checks on every pull request.
- **Done:** Setup 3, Claude reviews every pull request ([review.yml](../.github/workflows/review.yml)). It runs on Kim's Claude subscription, so when the subscription's limit is reached the review fails and has to be run again later.
- **Next:** Setup 4, the five agents.

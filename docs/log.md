# Work log

How each working session ended, newest first, so the next one can pick up from there. The [roadmap](../plans/roadmap.md) holds the plan and the status of each piece; this page holds what it cannot: what was left half-done, what was learned, and what is waiting for an answer.

Each entry is a few lines: **Done**, **Next**, and **Waiting for Kim** when something is.

## 28/12/2026

- **Done:** Docs 5, the standards. Oxlint stays, because ESLint's TypeScript plugin does not support TypeScript 7 yet. Docs 6, the README and the instructions for AI agents.
- **Done:** the full set of docs is approved. Setup 0: the two sample lessons with BBC texts are replaced by our own ("A garden for all ages" and "Faces in everyday things"), and every commit was rewritten without them, so commit ids from before today no longer match.
- **Decided:** a lesson made from a link always links to the exact page it came from, in a `link` field of its own.
- **Done:** Setup 1, the code is public at [KimKhanhDo/notebee](https://github.com/KimKhanhDo/notebee). Setup 2, the automatic checks on every pull request.
- **Done:** Setup 3, Claude reviews every pull request ([review.yml](../.github/workflows/review.yml)). It runs on Kim's Claude subscription, so when the subscription's limit is reached the review fails and has to be run again later.
- **Done:** Setup 4, the agent team ([build-piece](../.claude/skills/build-piece/SKILL.md)). It was tried on a check for broken links between the docs: the plan was ready at the first review, and the code passed its 14 tests without changing them.
- **Decided:** Claude merges by itself once the checks and the review pass.
- **Done:** one job, one session. A session starts by saying what it will do ([pick-up](../.claude/skills/pick-up/SKILL.md)) and ends by opening the next one ([hand-over](../.claude/skills/hand-over/SKILL.md)). A hook reminds Claude to hand over when the context is half full.
- **Half-done:** Clean-up 1, on the branch `clean-up-1` (not pushed), after step 5 of `build-piece`. The plan is [clean-up-1.md](../plans/clean-up-1.md).
  - **Works:** `npm run screenshots` takes 316 pictures of the app before and after the branch, on a Mac, and compares them exactly: about 5 minutes the first time, 2 and a quarter after that. The leader ran it once more after the agent's three runs: all passed. A 1 px change to a padding and one step of a colour each made it fail.
  - **Left:** read the test code; review it on this computer before the push; the "Screenshots" step in `checks.yml` (pull requests only, `fetch-depth: 0`, `npx playwright install --with-deps chromium webkit`, a longer `timeout-minutes`, and on failure keep `playwright-report` and `test-results`); the docs the plan names; then steps 6 to 9. It has never run on Linux.
  - **To settle in the review:** the tests of a branch also run on the old app, so a later piece that adds a state or renames a label fails while taking the "before" pictures.
  - **Tried and dropped:** stored pictures drawn in Docker. They came to 45 MB, and Kim does not want pictures in git. Chromium needs `--disable-partial-raster`, or 4 pixels of one picture change now and then.
  - **Seen in the pictures, not fixed:** on an iPhone "Creating quiz..." takes two lines inside its button. The buttons on four error screens have no styling: S3 and S6 could not load, S4 could not start or open a run.
- **Next:** finish Clean-up 1, then the agent team (a leader in every job, code review also before the push), then Clean-up 2.

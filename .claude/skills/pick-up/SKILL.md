---
name: pick-up
description: Pick up the work where the last session stopped.
disable-model-invocation: true
---

1. Read `plans/roadmap.md`, the newest entry in `docs/log.md`, and `docs/decisions.md` if it exists. Run `git status` and `git log --oneline -10`; if the repo has a remote, also list the open pull requests with `gh pr list`.
2. Compare them. Where the roadmap or log disagrees with git, git is right: name the difference.
3. Tell Kim, in Vietnamese and in under 10 lines: what was finished last, any uncommitted or half-done work, what is waiting for Kim's answer, and the next piece with what it gives the learner.
4. If something waits for Kim, or the next piece needs Kim's approval (roadmap, "How a piece gets built" and "Kim decides first"), ask and stop. Otherwise start the piece with the `build-piece` skill.

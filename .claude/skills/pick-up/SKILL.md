---
name: pick-up
description: Pick up the work where the last session stopped. Use when a session starts with "Pick up the work", or when Kim asks to go on with the project.
---

1. Read `plans/roadmap.md`, the newest entry in `docs/log.md`, and `docs/decisions.md` if it exists. Run `git status` and `git log --oneline -10`; if the repo has a remote, also list the open pull requests with `gh pr list`.
2. Compare them. Where the roadmap or log disagrees with git, git is right: name the difference.
3. Before any other work, tell Kim, in Vietnamese and in under 10 lines:
   - what was finished last, and any uncommitted or half-done work;
   - what this session will do, step by step in plain words, and which part of the project it changes: the app, the docs or only how Claude works;
   - what is waiting for Kim's answer.
4. This session does one job: the one named in the prompt, or else the half-done one, or else the next piece. If something it needs waits for Kim, or it needs Kim's approval (roadmap, "How a piece gets built" and "Kim decides first"), ask and stop. Otherwise start: a roadmap piece with the `build-piece` skill, a half-done one from the step the log names.
5. When the job is finished, use the `hand-over` skill.

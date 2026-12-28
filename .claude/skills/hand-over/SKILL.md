---
name: hand-over
description: Save the work and open a new session for what comes next. Use when a job is finished, or in the middle of one when the context is about half full.
---

One job, one session. A job is a roadmap piece or something of that size.

1. **Save.**
   - Job finished: its pull request is merged. Switch to `main` and pull. The roadmap and the log were updated in the pull request.
   - Job not finished: commit what is there on its branch, saying in the message what does not work yet. Keep the plan. In the newest entry of `docs/log.md`, add **Half-done:** with the branch, the step of `build-piece` it is on, what works, what is left, and anything tried that failed. Commit that too. Do not push it: a push starts a review.
   - Update your memory with what the repo does not hold, such as what Kim said. Keep it short.
2. **Tell Kim**, in Vietnamese and in a few lines: what is done, what the next session will do and what it will not touch, and anything Kim has to answer first.
3. **Open the new session**, with the prompt URL-encoded:

   ```
   open "vscode://anthropic.claude-code/open?prompt=Pick%20up%20the%20work%3A%20Clean-up%201"
   ```

   Start the prompt with "Pick up the work", then the name of the job. Do not start it with `/`: VS Code changes that character in links, so the command does not run. The link only fills in the prompt, so ask Kim to press Enter in the new tab.
4. **Stop.** Do not start the next job in this session.

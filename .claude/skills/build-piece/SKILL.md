---
name: build-piece
description: Build one piece of the roadmap with the agent team, from its plan to the merged pull request. Use when starting a piece from plans/roadmap.md.
---

The leader follows these steps. Who does what, and how to hand out work, is in `.claude/leader.md`; the rules agreed with Kim are in `plans/roadmap.md`, "How a piece gets built".

A round is one trip back to an agent, or one push to fix a check or a finding. After 3 rounds on the same step without success, mark the piece Blocked in the roadmap, note what was tried in the log, and ask Kim.

1. **Check it may start.** The pieces before it are Done and "Kim decides first" is settled. From "New screens" on, explain the piece to Kim in Vietnamese and wait for a yes. A visual change needs a mock-up Kim has approved.
2. **Plan.** Branch from an up-to-date `main`. Read the files the piece will change, and the ones around them, against the standards: the reviews leave out what was there before, so this is where it gets noticed. Write `plans/<piece>.md`, such as `plans/clean-up-1.md`, in under a page:
   - **Goal:** what is different afterwards, and for whom.
   - **From the docs:** links to the sections and acceptance criteria it follows.
   - **Changes:** files, and the names of new functions.
   - **Tidy up:** what in those files breaks the standards and gets fixed in this piece. Something large gets its own piece in the roadmap.
   - **Done when:** lines that can each be tested or checked.
   - **Tests:** which new tests are needed and what each would catch, and which existing ones become unnecessary. No new check on GitHub without a reason.
   - **Not in this piece.**
3. **Review the plan.** Give its path to `plan-reviewer`. Settle every "must change" point. Send it back only if the plan changed a lot.
4. **Tests.** Give the plan to `test-writer`. Its proof must show that each test fails because the behaviour is missing. Then `git add` the tests without committing: from now on `git diff` shows whether anyone touches them.
   A piece that changes no behaviour gets no new tests: the ones that exist must keep passing. Say so in the plan and skip this step.
5. **Code.** Give the plan and the test files to `coder`. Afterwards:
   - `git diff` on the test files is empty, and `git status` shows no file the piece should not touch.
   - The answer lists every check as passed.
   - On `TEST_DEFECT`, read the doc and decide who is right. If the test is wrong, `test-writer` fixes it, and the pull request says so.
6. **Docs.** Update the docs the change made untrue, the roadmap (status and "Now") and the log. Commit.
7. **Review before the push.** Write the change to a file and give its path and the plan to a new `code-reviewer`:

   ```sh
   mkdir -p .review && git diff origin/main...HEAD > .review/changes.diff
   ```

   Hand each finding to its owner: code to `coder`, tests to `test-writer`, docs to yourself. Commit the fixes and review again with a new `code-reviewer`, until it answers `CLEAN`. A finding you do not agree with needs a reason from the docs or the code; write it in the pull request.
8. **Push.** Delete the plan: the pull request keeps what matters from it. Commit, push and open the pull request. The `Code review` check reviews it once more. Treat its findings the same way, or reply to one with the reason it is not a problem and run the review again.
9. **Merge** when every check has passed: `gh pr merge --squash --delete-branch`.
10. **Hand over** with the `hand-over` skill: the next piece gets a new session.

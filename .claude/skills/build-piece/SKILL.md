---
name: build-piece
description: Build one piece of the roadmap with the agent team, from its plan to the merged pull request. Use when starting a piece from plans/roadmap.md.
---

You are the leader: you plan, hand out the work and check it. The rules behind these steps are in `plans/roadmap.md`, "How a piece gets built".

A round is one trip back to an agent, or one push to fix a check or a finding. After 3 rounds on the same step without success, mark the piece Blocked in the roadmap, note what was tried in the log, and ask Kim.

1. **Check it may start.** The pieces before it are Done and "Kim decides first" is settled. From "New screens" on, explain the piece to Kim in Vietnamese and wait for a yes. A visual change needs a mock-up Kim has approved.
2. **Plan.** Branch from an up-to-date `main`. Write `plans/<piece>.md`, such as `plans/clean-up-1.md`, in under a page:
   - **Goal:** what is different afterwards, and for whom.
   - **From the docs:** links to the sections and acceptance criteria it follows.
   - **Changes:** files, and the names of new functions.
   - **Done when:** lines that can each be tested or checked.
   - **Not in this piece.**
3. **Review the plan.** Give its path to `plan-reviewer`. Settle every "must change" point. Send it back only if the plan changed a lot.
4. **Tests.** Give the plan to `test-writer`. Run the new tests yourself and see them fail for the right reason. Then `git add` them without committing: from now on `git diff` shows whether anyone touches them.
   A piece that changes no behaviour gets no new tests: the ones that exist, and the screenshots, must keep passing. Say so in the plan and skip this step.
5. **Code.** Give the plan and the test files to `coder`. Afterwards:
   - `git diff` on the test files is empty.
   - Read the whole change yourself, and run the checks yourself.
   - On `TEST_DEFECT`, read the doc and decide who is right. If the test is wrong, `test-writer` fixes it, and the pull request says so.
6. **Finish.** Update the docs the change made untrue, the roadmap (status and "Now") and the log. Delete the plan: the pull request keeps what matters from it. Commit, push and open the pull request.
7. **Review.** The `Code review` check reviews the pull request. Fix each finding, or reply to it with the reason it is not a problem and run the review again.
8. **Merge** when every check has passed: `gh pr merge --squash --delete-branch`. Tell Kim in Vietnamese, in a few lines, what is different now and which piece is next.

Agents start without this conversation: give them paths and what they cannot find in the files, not your opinion of the answer. Run one agent at a time, because they share the same files.

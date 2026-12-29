import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { whyNot } from "../../.claude/hooks/roles.mjs";

const edit = (role, path) => whyNot(role, "Edit", { path });
const run = (role, command) => whyNot(role, "Bash", { command });

const CODE = "frontend/src/features/quiz/select.ts";
const TEST = "frontend/src/features/quiz/select.test.ts";

describe("who may change which file", () => {
  it.each([
    ["coder", CODE],
    ["coder", "backend/src/server.ts"],
    ["coder", ".github/workflows/checks.yml"],
    ["coder", ".claude/hooks/roles.mjs"],
    ["coder", ".claude/hooks/role-guard.mjs"],
    ["coder", ".claude/hooks/after-edit.mjs"],
    ["coder", ".gitignore"],
    ["test-writer", TEST],
    ["test-writer", "frontend/src/features/quiz/QuizPage.test.tsx"],
    ["test-writer", "frontend/src/test/render.tsx"],
    ["test-writer", "frontend/screenshots/s4-quiz.shots.ts"],
    ["leader", "plans/clean-up-2.md"],
    ["leader", "docs/images/screen-dashboard.png"],
    ["leader", "frontend/CLAUDE.md"],
    ["leader", ".claude/agents/coder.md"],
    ["leader", ".claude/settings.json"],
    ["leader", ".claude/leader.md"],
    ["leader", ".claude/skills/build-piece/SKILL.md"],
    ["leader", ".impeccable/mocks/overview/overview.html"],
  ])("%s may change %s", (role, path) => {
    expect(edit(role, path)).toBeNull();
  });

  it.each([
    ["coder", TEST, "test-writer"],
    ["coder", "frontend/screenshots/helpers.ts", "test-writer"],
    ["coder", "docs/screens.md", "leader"],
    ["coder", "frontend/src/mocks/README.md", "leader"],
    ["coder", ".claude/settings.json", "leader"],
    ["coder", ".claude/leader.md", "leader"],
    ["coder", ".claude/agents/coder.md", "leader"],
    ["coder", ".claude/skills/build-piece/SKILL.md", "leader"],
    ["leader", ".claude/hooks/roles.mjs", "coder"],
    ["leader", ".claude/hooks/role-guard.mjs", "coder"],
    ["leader", ".gitignore", "coder"],
    ["test-writer", ".claude/hooks/roles.mjs", "coder"],
    ["test-writer", CODE, "coder"],
    ["test-writer", "plans/clean-up-2.md", "leader"],
    ["leader", CODE, "coder"],
    ["leader", TEST, "test-writer"],
    ["code-reviewer", CODE, "coder"],
    ["plan-reviewer", "plans/clean-up-2.md", "leader"],
    ["general-purpose", CODE, "coder"],
  ])("%s may not change %s: that is the job of the %s", (role, path, owner) => {
    expect(edit(role, path)).toContain(`the ${owner}'s`);
  });
});

describe("who may run which command", () => {
  it.each([
    "git commit -m x",
    "cd frontend && git add .",
    "git -C .. push",
    "git checkout -- a.ts",
    "git stash",
    "gh pr merge 8",
    // In brackets, inside $( ), or after a command sent to the background.
    "(git commit -m x)",
    "cd frontend && (git add .)",
    "echo $(git stash)",
    "sleep 1 & git push",
    // Quotes elsewhere on the line do not hide a real command.
    'echo "a|b" && git push',
    "echo 'a;b'; git push",
    'echo "a"\ngit push',
    'echo "it\'s done" && git push',
    'echo "say \\"hi\\"" && git push',
    "echo don\\'t && git push",
    'git -C "my folder" push',
    'git commit -m "fix a && b"',
    // On a line continued with a backslash. An escaped backslash does not continue the line.
    "cd frontend && \\\ngit push",
    "npm test && \\\n  git commit -m x",
    "echo a\\\\\ngit push",
    // After a shell keyword, or in braces.
    "for f in a b; do git add $f; done",
    "if npm test; then git commit -m x; fi",
    "if false; then ls; else git push; fi",
    "if git push; then ls; fi",
    "if false; then ls; elif git stash; then ls; fi",
    "while git pull; do sleep 1; done",
    "until git push; do sleep 1; done",
    "! git push",
    "if npm test; then gh pr merge 8; fi",
    "{ git push; }",
    "time git push",
  ])("only the leader may run %s", (command) => {
    expect(run("coder", command)).toContain("the leader's");
    expect(run("test-writer", command)).toContain("the leader's");
    expect(run("leader", command)).toBeNull();
  });

  it.each([
    "git diff --stat",
    "git status",
    "git log --oneline -5",
    "git --no-pager show HEAD:frontend/package.json",
    "npm test",
    'grep -rn "git commit" docs',
    "cat .gitignore",
    // Separators inside quotes are only text.
    'grep -rnE "gh pr|git push" docs',
    "grep -rnE 'gh pr|git push' docs",
    'grep -rn "done; git push" docs',
    "grep -rn 'npm test && git commit' docs",
    'echo "to send it:\ngit push"',
    'grep -rn "say \\"no|git push\\"" docs',
    'grep -rn "(git commit -m x)" docs',
    "grep -rn 'echo $(git stash)' docs",
    'grep -rn "sleep 1 & git push" docs',
    // Commands that only read, written in the same ways.
    'git -C "my folder" status',
    "(git status)",
    "echo $(git rev-parse HEAD)",
    "git log 2>&1",
    "git \\\nstatus",
    "cd frontend && \\\ngit status",
    "for f in a b; do git diff $f; done",
    "if npm test; then git status; fi",
    "if false; then ls; else git log; fi",
    "if git diff --quiet; then ls; fi",
    "while git status; do sleep 1; done",
    "! git diff --quiet",
    "{ git status; }",
    "time git log",
    // A keyword that is only a word to print.
    "echo do git push",
  ])("everyone may run %s", (command) => {
    expect(run("coder", command)).toBeNull();
  });
});

describe("the hook, run the way Claude Code does", () => {
  const root = join(import.meta.dirname, "..", "..");
  const hook = (input) =>
    spawnSync("node", [join(root, ".claude/hooks/role-guard.mjs")], { input: JSON.stringify(input), encoding: "utf8" });
  const editing = (path, more) => ({ tool_name: "Edit", tool_input: { file_path: path }, cwd: root, ...more });

  it("stops a helper agent that does another one's job, and says whose it is", () => {
    const result = hook(editing(join(root, TEST), { agent_id: "a1", agent_type: "coder" }));
    expect(result.status).toBe(2);
    expect(result.stderr).toContain("test-writer");
  });

  it("takes the main conversation for the leader", () => {
    expect(hook(editing(join(root, CODE))).status).toBe(2);
    expect(hook(editing(join(root, "docs/log.md"))).status).toBe(0);
  });

  it("stops a helper agent's git command, and lets the main conversation run it", () => {
    const pushing = (more) => ({ tool_name: "Bash", tool_input: { command: "git push" }, cwd: root, ...more });
    const helper = hook(pushing({ agent_id: "a1", agent_type: "coder" }));
    expect(helper.status).toBe(2);
    expect(helper.stderr).toContain("the leader's");
    expect(hook(pushing()).status).toBe(0);
  });

  it("leaves files outside the project alone", () => {
    expect(hook(editing("/tmp/notes.ts")).status).toBe(0);
  });

  it("stops the change when it cannot read what is being asked", () => {
    expect(spawnSync("node", [join(root, ".claude/hooks/role-guard.mjs")], { input: "not json" }).status).toBe(2);
  });
});

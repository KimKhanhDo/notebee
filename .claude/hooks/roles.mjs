// Whose job is what in the agent team (CLAUDE.md, "Agents"). Used by role-guard.mjs.
// It catches an agent that drifts into another one's job. It is not a security wall: a shell command
// such as `sed -i` can still change a file, and git inside quotes (`bash -c "git push"`) is not seen,
// so the leader also looks at `git diff` and `git log`.

// The first line that matches says who owns a file. Paths start at the root of the project.
const OWNERS = [
  [/^(docs|plans|\.claude|\.impeccable)\/|\.md$|^\.gitignore$/, "leader"],
  [/\.test\.(tsx?|m?js)$|^frontend\/(src\/test|screenshots)\//, "test-writer"],
  [/./, "coder"],
];

// Git commands that only read. Every other one, and all of `gh`, is for the leader.
const READS = /^(diff|status|log|show|blame|grep|ls-files|rev-parse|merge-base|cat-file)$/;

// Quoted text and escaped characters: words to search for or a message, not commands.
const QUOTED = /\\.|"(?:\\.|[^"\\])*"|'[^']*'/gs;

const ownerOf = (path) => OWNERS.find(([pattern]) => pattern.test(path))[1];

// The git or gh command in one part of a command line that changes something, or null.
function changeInGit(part) {
  const [, tool, rest] = part.trim().match(/^(?:\w+=\S*\s+)*(git|gh)\s+(.*)$/s) ?? [];
  if (!tool) return null;
  if (tool === "gh") return "gh";
  const command = rest.replace(/^(?:(?:-C|-c)\s+\S+\s+|-\S+\s+)*/, "").split(/\s/)[0];
  return READS.test(command) ? null : `git ${command}`;
}

// Why this role may not do this, or null when it may.
export function whyNot(role, tool, { path, command }) {
  if (tool === "Bash") {
    if (role === "leader") return null;
    const change = command
      .replace(QUOTED, "text")
      .split(/[;|&\n()`]/)
      .map(changeInGit)
      .find(Boolean);
    return change ? `\`${change}\` is the leader's job, not the ${role}'s. Leave it and mention it in your answer.` : null;
  }
  const owner = ownerOf(path);
  if (owner === role) return null;
  const next = role === "leader" ? `Hand it to \`${owner}\`.` : "Leave it and mention it in your answer.";
  return `Changing ${path} is the ${owner}'s job, not the ${role}'s. ${next}`;
}

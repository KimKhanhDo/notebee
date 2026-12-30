// It catches an agent that drifts into another one's job. It is not a security wall: a shell command
// such as `sed -i` can still change a file, and git is not seen inside quotes (`bash -c "git push"`),
// run by another command (`xargs git add`, `sudo git push`, `find -exec git ...`), called by its path
// (`/usr/bin/git push`) or after an option of `time` (`time -p git push`). So the leader also looks at
// `git diff` and `git log`.

// The first line that matches says who owns a file. Paths start at the root of the project.
const OWNERS = [
  [/^\.claude\/hooks\//, "coder"],
  [/^(docs|plans|\.claude|\.impeccable)\/|\.md$/, "leader"],
  [/\.test\.(tsx?|m?js)$|^frontend\/src\/test\//, "test-writer"],
  [/./, "coder"],
];

const READS = /^(diff|status|log|show|blame|grep|ls-files|rev-parse|merge-base|cat-file)$/;

// Quoted and escaped text is words or a message, not commands.
const QUOTED = /\\.|"(?:\\.|[^"\\])*"|'[^']*'/gs;

// Also finds them after shell keywords, `{`, `!` or `NAME=value`.
const GIT = /^(?:(?:if|then|else|elif|while|until|do|time|!|\{|\w+=\S*)\s+)*(git|gh)\s+(.*)$/s;

const ownerOf = (path) => OWNERS.find(([pattern]) => pattern.test(path))[1];

function changeInGit(part) {
  const [, tool, rest] = part.trim().match(GIT) ?? [];
  if (!tool) return null;
  if (tool === "gh") return "gh";
  const command = rest.replace(/^(?:(?:-C|-c)\s+\S+\s+|-\S+\s+)*/, "").split(/\s/)[0];
  return READS.test(command) ? null : `git ${command}`;
}

export function whyNot(role, tool, { path, command }) {
  if (tool === "Bash") {
    if (role === "leader") return null;
    const change = command
      // A backslash at the end of a line joins it to the next one.
      .replace(QUOTED, (match) => (match === "\\\n" ? "" : "text"))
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

// PostToolUse hook for Edit/Write: enforces CLAUDE.md rules on every edit.
// Exit 2 sends the message back to Claude so it fixes the problem.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join, relative } from "node:path";

const root = join(import.meta.dirname, "..", "..");
const frontend = join(root, "frontend");

const input = JSON.parse(readFileSync(0, "utf8"));
const file = input.tool_input?.file_path ?? input.tool_response?.filePath;
if (!file || file.includes("node_modules")) process.exit(0);
const rel = relative(root, file);
if (rel.startsWith("..")) process.exit(0); // outside the repo

const problems = [];

// 1. No em dashes anywhere (CLAUDE.md conventions).
try {
  const EM_DASH = String.fromCharCode(0x2014); // not written literally, so this file passes its own check
  const lines = readFileSync(file, "utf8").split("\n");
  const hits = lines.flatMap((l, i) => (l.includes(EM_DASH) ? [i + 1] : []));
  if (hits.length) problems.push(`${rel}: em dash on line(s) ${hits.join(", ")}. Use a hyphen, comma or colon.`);
} catch {
  // file deleted or unreadable: nothing to check
}

// Runs a tool installed in frontend/node_modules (never downloaded), without a shell.
function run(args, label) {
  try {
    execFileSync("npx", ["--no-install", ...args], { cwd: frontend, stdio: "pipe", encoding: "utf8" });
  } catch (e) {
    const out = `${e.stdout ?? ""}${e.stderr ?? ""}`.trim().split("\n").slice(0, 30).join("\n");
    problems.push(`${label} failed:\n${out}`);
  }
}

const inFrontend = rel.startsWith("frontend/");

// 2. Format the edited file with Prettier (it skips what .prettierignore lists, such as Markdown and mock data).
if (inFrontend) run(["prettier", "--write", "--ignore-unknown", "--log-level", "warn", file], "Prettier");

// 3. Lint the edited code with Oxlint (frontend/.oxlintrc.json).
if (inFrontend && /\.(tsx?|mjs|js)$/.test(rel)) run(["oxlint", "--deny-warnings", file], "Lint (oxlint)");

// 4. Typecheck after TypeScript or mock JSON edits (JSON is imported by fixtures.ts).
if (inFrontend && /\.(tsx?|json)$/.test(rel)) run(["tsc"], "Typecheck (tsc)");

// 5. Mock checker after mock data edits (ai-content.md, "Automatic checks").
if (/^frontend\/src\/mocks\/(data|raw)\//.test(rel)) run(["node", "scripts/check-mocks.mjs"], "check-mocks");

if (problems.length) {
  process.stderr.write(problems.join("\n\n") + "\n");
  process.exit(2);
}

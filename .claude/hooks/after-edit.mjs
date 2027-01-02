import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join, relative } from "node:path";

const root = join(import.meta.dirname, "..", "..");

const input = JSON.parse(readFileSync(0, "utf8"));
const file = input.tool_input?.file_path ?? input.tool_response?.filePath;
if (!file || file.includes("node_modules")) process.exit(0);
const rel = relative(root, file);
if (rel.startsWith("..")) process.exit(0);

const problems = [];

try {
  const EM_DASH = String.fromCharCode(0x2014); // not written literally, so this file passes its own check
  const lines = readFileSync(file, "utf8").split("\n");
  const hits = lines.flatMap((l, i) => (l.includes(EM_DASH) ? [i + 1] : []));
  if (hits.length) problems.push(`${rel}: em dash on line(s) ${hits.join(", ")}. Use a hyphen, comma or colon.`);
} catch {
  // file deleted or unreadable: nothing to check
}

// Each folder has its own tools.
const project = ["frontend", "backend"].find((name) => rel.startsWith(`${name}/`));

function run(args, label) {
  try {
    execFileSync("npx", ["--no-install", ...args], { cwd: join(root, project), stdio: "pipe", encoding: "utf8" });
  } catch (e) {
    const out = `${e.stdout ?? ""}${e.stderr ?? ""}`.trim().split("\n").slice(0, 30).join("\n");
    problems.push(`${label} failed:\n${out}`);
  }
}

if (project) run(["prettier", "--write", "--ignore-unknown", "--log-level", "warn", file], "Prettier");

if (project && /\.(tsx?|mjs|js)$/.test(rel)) run(["oxlint", "--deny-warnings", file], "Lint (oxlint)");

// JSON too: fixtures.ts imports the mock data.
if (project && /\.(tsx?|json)$/.test(rel)) run(["tsc"], "Typecheck (tsc)");

if (/^frontend\/src\/mocks\/(data|raw)\//.test(rel)) run(["node", "scripts/check-mocks.mjs"], "check-mocks");

if (problems.length) {
  process.stderr.write(problems.join("\n\n") + "\n");
  // Exit code 2 sends the message back to Claude.
  process.exit(2);
}

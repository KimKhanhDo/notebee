// PreToolUse hook: each agent does its own job and no other. The rules are in roles.mjs.
// Exit 2 stops the tool and sends the message to the agent that called it.
import { readFileSync } from "node:fs";
import { isAbsolute, join, relative, resolve } from "node:path";
import { whyNot } from "./roles.mjs";

const root = join(import.meta.dirname, "..", "..");

try {
  const input = JSON.parse(readFileSync(0, "utf8"));
  // Only a helper agent has an id. The main conversation is always the leader.
  const role = input.agent_id ? (input.agent_type ?? "unknown agent") : "leader";
  const { file_path, notebook_path, command = "" } = input.tool_input;
  const file = file_path ?? notebook_path;
  const path = file && relative(root, resolve(input.cwd ?? root, file));
  const outside = path && (path.startsWith("..") || isAbsolute(path));

  const reason = outside ? null : whyNot(role, input.tool_name, { path, command });
  if (reason) {
    process.stderr.write(`${reason}\n`);
    process.exitCode = 2;
  }
} catch (error) {
  process.stderr.write(`The role guard could not read this call, so it was stopped: ${error.message}\n`);
  process.exitCode = 2;
}

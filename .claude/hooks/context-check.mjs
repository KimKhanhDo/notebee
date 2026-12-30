import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { reminderStep, tokensInUse } from "./context-use.mjs";

try {
  const input = JSON.parse(readFileSync(0, "utf8"));
  if (input.agent_id) process.exit(0); // a helper agent cannot hand over the session

  const memory = join(tmpdir(), `notebee-context-${input.session_id}`);
  let lastStep = null;
  try {
    lastStep = Number(readFileSync(memory, "utf8"));
  } catch {
    // no reminder yet in this session
  }

  const tokens = tokensInUse(readFileSync(input.transcript_path, "utf8"));
  // Only newer versions of Claude Code send context_window (2.1.358 does, 2.1.337 does not).
  const size = input.context_window?.context_window_size;
  // Below half again: the context has been compacted, so the reminders start over.
  if (tokens && tokens < size / 2) rmSync(memory, { force: true });
  const step = reminderStep(tokens, size, lastStep);
  if (step !== null) {
    writeFileSync(memory, String(step));
    const additionalContext =
      `The context of this session is over ${step}% full. Finish the small step you are on, ` +
      "then hand the job over to a new session with the `hand-over` skill. " +
      "If the job is nearly done, finish it first.";
    console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: "PostToolUse", additionalContext } }));
  }
} catch {
  // the input or the transcript has changed shape: no reminder is better than an error after every tool
}

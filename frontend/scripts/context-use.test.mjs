import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { reminderStep, tokensInUse } from "../../.claude/hooks/context-use.mjs";

// One line of a transcript: an answer from Claude, with the tokens it used.
const answer = (usage, more = {}) => JSON.stringify({ type: "assistant", message: { usage }, ...more });
const USAGE = {
  input_tokens: 2,
  cache_read_input_tokens: 50_000,
  cache_creation_input_tokens: 10_000,
  output_tokens: 500,
};

describe("tokensInUse", () => {
  it("adds up what the last answer read and wrote", () => {
    const transcript = [answer({ input_tokens: 9 }), answer(USAGE), '{"type":"user"}', ""].join("\n");
    expect(tokensInUse(transcript)).toBe(60_502);
  });

  it("leaves out the answers of helper agents, which have a context of their own", () => {
    const transcript = [answer(USAGE), answer({ input_tokens: 9 }, { isSidechain: true })].join("\n");
    expect(tokensInUse(transcript)).toBe(60_502);
  });

  it("leaves out answers that used nothing, such as error messages", () => {
    expect(tokensInUse([answer(USAGE), answer({ input_tokens: 0, output_tokens: 0 })].join("\n"))).toBe(60_502);
  });

  it("skips a last line that is only half written", () => {
    expect(tokensInUse(`${answer(USAGE)}\n{"type":"assistant","mess`)).toBe(60_502);
  });

  it("is null when no answer says what it used", () => {
    expect(tokensInUse("")).toBeNull();
    expect(tokensInUse('{"type":"assistant"}\nnull\nnot JSON')).toBeNull();
    expect(tokensInUse(answer({ input_tokens: "many" }))).toBeNull();
  });
});

describe("reminderStep", () => {
  it("is null below half", () => {
    expect(reminderStep(499_999, 1_000_000, null)).toBeNull();
  });

  it("reminds at half", () => {
    expect(reminderStep(500_000, 1_000_000, null)).toBe(50);
    expect(reminderStep(100_000, 200_000, null)).toBe(50);
  });

  it("does not repeat a reminder until another tenth is used", () => {
    expect(reminderStep(599_999, 1_000_000, 50)).toBeNull();
    expect(reminderStep(600_000, 1_000_000, 50)).toBe(60);
  });

  it("is null when the size or the use is not known", () => {
    expect(reminderStep(null, 1_000_000, null)).toBeNull();
    expect(reminderStep(500_000, undefined, null)).toBeNull();
    expect(reminderStep(500_000, 0, null)).toBeNull();
  });
});

describe("the hook", () => {
  const HOOK = join(import.meta.dirname, "../../.claude/hooks/context-check.mjs");
  let folder;
  beforeEach(() => {
    folder = mkdtempSync(join(tmpdir(), "context-check-"));
    writeFileSync(join(folder, "transcript.jsonl"), answer(USAGE)); // 60,502 tokens
  });
  afterEach(() => rmSync(folder, { recursive: true }));

  // Runs the hook as Claude Code 2.1.358 does after a tool. Its own notes go to the test's folder.
  const run = (more) => {
    const input = {
      session_id: "a-session",
      transcript_path: join(folder, "transcript.jsonl"),
      hook_event_name: "PostToolUse",
      tool_name: "Bash",
      context_window: { context_window_size: 100_000 },
      ...more,
    };
    const { status, stdout, stderr } = spawnSync(process.execPath, [HOOK], {
      input: JSON.stringify(input),
      env: { ...process.env, TMPDIR: folder, TEMP: folder, TMP: folder },
      encoding: "utf8",
    });
    expect({ status, stderr }).toEqual({ status: 0, stderr: "" });
    return stdout && JSON.parse(stdout).hookSpecificOutput.additionalContext;
  };

  it("tells Claude to hand over, once", () => {
    expect(run()).toMatch(/over 60% full.*`hand-over` skill/);
    expect(run()).toBe("");
  });

  it("starts again after the context has been made shorter", () => {
    const use = (tokens) => writeFileSync(join(folder, "transcript.jsonl"), answer({ input_tokens: tokens }));
    use(80_000);
    expect(run()).toContain("over 80% full");
    use(20_000);
    expect(run()).toBe("");
    use(50_000);
    expect(run()).toContain("over 50% full");
  });

  it("says nothing to a helper agent", () => {
    expect(run({ agent_id: "a-helper" })).toBe("");
  });

  it("says nothing when it cannot measure the context", () => {
    expect(run({ context_window: undefined })).toBe("");
    expect(run({ transcript_path: join(folder, "missing.jsonl") })).toBe("");
  });
});

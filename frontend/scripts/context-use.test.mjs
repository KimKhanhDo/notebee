import { describe, expect, it } from "vitest";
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

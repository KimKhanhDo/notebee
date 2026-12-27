import { describe, expect, it } from "vitest";
import { praiseFor } from "./praise";

describe("praiseFor", () => {
  it.each([
    [100, "Perfect!"],
    [99, "Great work!"],
    [80, "Great work!"],
    [79, "Good effort!"],
    [50, "Good effort!"],
    [49, "Keep going!"],
    [0, "Keep going!"],
  ])("%i%% gives %s", (percent, word) => {
    expect(praiseFor(percent)).toBe(word);
  });
});

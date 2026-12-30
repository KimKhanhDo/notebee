import { describe, expect, it } from "vitest";
import type { VocabEntry } from "../../types";
import { groupVocab } from "./groupVocab";

describe("groupVocab", () => {
  const word = (id: string, groupName: string, order: number) => ({ id, groupName, order }) as VocabEntry;

  it("groups by groupName in order of first appearance, words sorted by order", () => {
    const groups = groupVocab([word("c", "B", 3), word("a", "A", 1), word("d", "A", 4), word("b", "B", 2)]);
    expect(groups.map((g) => [g.name, g.entries.map((e) => e.id)])).toEqual([
      ["A", ["a", "d"]],
      ["B", ["b", "c"]],
    ]);
  });
});

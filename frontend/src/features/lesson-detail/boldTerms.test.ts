import { describe, expect, it } from "vitest";
import { fixtures } from "../../mocks/fixtures";
import { boldTerms } from "./boldTerms";

const boldWords = (text: string, terms: string[]) =>
  boldTerms(text, terms)
    .filter((p) => p.bold)
    .map((p) => p.text);

describe("boldTerms", () => {
  it("bolds each vocabulary term in the text, ignoring case, whole words only", () => {
    expect(boldTerms("Retire early? Most people retire at 65.", ["retire"])).toEqual([
      { text: "Retire", bold: true },
      { text: " early? Most people ", bold: false },
      { text: "retire", bold: true },
      { text: " at 65.", bold: false },
    ]);
    expect(boldWords("The retirees met.", ["retire"])).toEqual([]);
    expect(boldTerms("", ["retire"])).toEqual([]);
    expect(boldTerms("No words here.", [])).toEqual([{ text: "No words here.", bold: false }]);
  });

  it("bolds regular forms: -s, -es, -ed, -d, -ing, y to -ies / -ied, a dropped e, a doubled consonant", () => {
    const text =
      "She perceives faces; he perceived them. Two illusions. The bus passes. They organised it, organising more. " +
      "It carries. It carried. He stopped, stopping twice.";
    expect(boldWords(text, ["perceive", "illusion", "pass", "organise", "carry", "stop"])).toEqual([
      "perceives",
      "perceived",
      "illusions",
      "passes",
      "organised",
      "organising",
      "carries",
      "carried",
      "stopped",
      "stopping",
    ]);
  });

  it("bolds a phrase when each of its words takes a regular form, and prefers the longer term", () => {
    expect(boldWords("We were looking forward to it.", ["look forward to", "look"])).toEqual(["looking forward to"]);
    expect(boldWords("They join in. She joined\nin.", ["join in"])).toEqual(["join in", "joined\nin"]);
  });

  it("leaves irregular forms and split phrasal verbs plain", () => {
    expect(boldWords("We went home. Look it up.", ["go", "look up"])).toEqual([]);
  });

  // Every form of a word that appears in the summary or the transcript.
  it.each([
    {
      title: "Faces in everyday things",
      expected: [
        "inanimate",
        "phenomenon",
        "illusion",
        "perceives",
        "trigger",
        "pinpointed",
        "circuit",
        "neural",
        "Assemble",
        "miscellaneous",
        "peripheral field",
        "optimised",
        "cues",
        "threat",
        "primates",
        "impaired",
        "autism",
      ],
    },
    {
      // "heard on the grapevine" stays plain: an irregular form.
      title: "A garden for all ages",
      expected: [
        "generation",
        "generations",
        "retired",
        "join in",
        "fill a void",
        "such and such",
        "hear on the grapevine",
        "boost",
        "break down stereotypes",
        "breaking down stereotypes",
        "big characters",
        "lively",
        "Lively",
      ],
    },
  ])("bolds the mock lesson $title from its word list", ({ title, expected }) => {
    const { lesson } = fixtures.find((f) => f.lesson.title === title)!;
    const texts = [lesson.summary ?? "", ...lesson.transcript.map((s) => s.text)];
    expect(texts.join(" ")).not.toContain("**");
    const terms = lesson.vocab.map((v) => v.term);
    const words = new Set(texts.flatMap((t) => boldWords(t, terms)));
    expect([...words].sort()).toEqual([...expected].sort());
  });
});

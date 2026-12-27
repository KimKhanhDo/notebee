import { describe, expect, it } from "vitest";
import { fixtures } from "../mocks/fixtures";
import type { VocabEntry } from "../types";
import { boldTerms, groupVocab, isDialogue, parseBold, playerSource, sourceDisplay, youtubeEmbedUrl } from "./lesson";

// The bold words of a text, in order.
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

describe("parseBold", () => {
  it("splits plain and bold parts", () => {
    expect(parseBold("I **join in** and **retire**.")).toEqual([
      { text: "I ", bold: false },
      { text: "join in", bold: true },
      { text: " and ", bold: false },
      { text: "retire", bold: true },
      { text: ".", bold: false },
    ]);
  });

  it("merges words that are bold back to back", () => {
    expect(parseBold("**perceives** **illusions**")).toEqual([
      { text: "perceives", bold: true },
      { text: " ", bold: false },
      { text: "illusions", bold: true },
    ]);
  });

  it("keeps a lone ** as plain text", () => {
    expect(parseBold("a ** b")).toEqual([{ text: "a ** b", bold: false }]);
    expect(parseBold("")).toEqual([]);
  });
});

describe("isDialogue", () => {
  it("is a dialogue when segments have a speaker", () => {
    expect(isDialogue([{ order: 1, speaker: "Phil", text: "Hi" }])).toBe(true);
    expect(isDialogue([{ order: 1, text: "Paragraph" }])).toBe(false);
    expect(isDialogue([])).toBe(false);
  });
});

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

describe("youtubeEmbedUrl", () => {
  it.each([
    "https://www.youtube.com/watch?v=abc123&t=10",
    "https://youtu.be/abc123?si=x",
    "https://m.youtube.com/watch?v=abc123",
    "https://www.youtube.com/embed/abc123",
    "https://www.youtube.com/shorts/abc123",
  ])("finds the video id in %s", (url) => {
    expect(youtubeEmbedUrl(url)).toBe("https://www.youtube.com/embed/abc123");
  });

  it("gives undefined for other links", () => {
    expect(youtubeEmbedUrl("https://example.com/watch?v=abc")).toBeUndefined();
    expect(youtubeEmbedUrl("https://www.youtube.com/@bbclearningenglish")).toBeUndefined();
    expect(youtubeEmbedUrl("not a url")).toBeUndefined();
  });
});

describe("playerSource", () => {
  it("plays audio in an audio element and YouTube in an embed, else falls back to a link", () => {
    expect(playerSource({ type: "AUDIO", url: "https://x.test/a.mp3" })).toEqual({
      kind: "audio",
      src: "https://x.test/a.mp3",
    });
    expect(playerSource({ type: "YOUTUBE", url: "https://youtu.be/abc" })).toEqual({
      kind: "youtube",
      src: "https://www.youtube.com/embed/abc",
    });
    expect(playerSource({ type: "YOUTUBE", url: "https://example.com" })).toEqual({
      kind: "link",
      href: "https://example.com",
    });
  });
});

describe("sourceDisplay", () => {
  it("shows a link by its host name and a name as text", () => {
    expect(sourceDisplay("https://www.bbclearningenglish.com/x")).toEqual({
      text: "bbclearningenglish.com",
      href: "https://www.bbclearningenglish.com/x",
    });
    expect(sourceDisplay("BBC Learning English")).toEqual({ text: "BBC Learning English" });
  });
});

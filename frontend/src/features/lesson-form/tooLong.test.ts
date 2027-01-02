import { describe, expect, it } from "vitest";
import type { AiUsage } from "../../types";
import { emptyTranscript, type TranscriptDraft } from "./create";
import { tooLong, waysInstead } from "./tooLong";

const free: AiUsage = {
  freeLessonsPerDay: 2,
  freeLessonsLeft: 2,
  remakesPerDay: 10,
  remakesLeft: 10,
  monthlyBudgetUsedUp: false,
};
const ownKey: AiUsage = { ...free, aiKey: { provider: "ANTHROPIC", maskedKey: "sk-ant-...1234", works: true } };

const other = { ...emptyTranscript(), otherWay: true };
const paste = (text: string): TranscriptDraft => ({ ...other, tab: "PASTE", text });
const words = (lines: string[]): TranscriptDraft => ({ ...other, tab: "NONE", words: lines.join("\n") });
const upload = (file: File): TranscriptDraft => ({ ...other, tab: "PDF", file });
const pdfOf = (bytes: number) => new File([new Uint8Array(bytes)], "faces.pdf", { type: "application/pdf" });
const link: TranscriptDraft = { ...emptyTranscript(), link: "https://www.bbc.co.uk/learningenglish/ep-250101" };

const wordsUpTo = (count: number) => Array.from({ length: count }, (_, i) => `word ${i}`);
const LONG_TEXT = "a".repeat(50_001);
const TEN_MB = 10 * 1024 * 1024;
// What the server called too long, and whether the learner had an own key when it was sent.
const refusedAs = (content: string | File, withKey = false) => ({ content, ownKey: withKey });

describe("tooLong", () => {
  it("allows 50,000 characters, counted as they are sent, and not one more (S2-AC18)", () => {
    expect(tooLong(paste(`  ${"a".repeat(50_000)}\n\n`), free)).toBeUndefined();
    expect(tooLong(paste(LONG_TEXT), free)).toBe("TEXT");
  });

  it("allows 50 words, not counting blank lines and repeats, and not one more (S2-AC18)", () => {
    expect(tooLong(words([...wordsUpTo(50), "", "Word 0"]), free)).toBeUndefined();
    expect(tooLong(words(wordsUpTo(51)), free)).toBe("WORDS");
  });

  it("stops a PDF file over 10 MB, with an own key and before the usage is known too (S2-AC19)", () => {
    expect(tooLong(upload(pdfOf(TEN_MB)), free)).toBeUndefined();
    const big = upload(pdfOf(TEN_MB + 1));
    expect(tooLong(big, free)).toBe("PDF_FILE");
    expect(tooLong(big, ownKey)).toBe("PDF_FILE");
    expect(tooLong(big, undefined)).toBe("PDF_FILE");
    expect(tooLong(big, free, refusedAs(big.file!))).toBe("PDF_FILE");
  });

  it("allows 500,000 characters or 500 words with an own key, and not one more (S2-AC18)", () => {
    expect(tooLong(paste("a".repeat(500_000)), ownKey)).toBeUndefined();
    expect(tooLong(paste("a".repeat(500_001)), ownKey)).toBe("TEXT");
    expect(tooLong(words(wordsUpTo(500)), ownKey)).toBeUndefined();
    expect(tooLong(words(wordsUpTo(501)), ownKey)).toBe("WORDS");
  });

  it("leaves a text or a word list to the server while the usage is unknown, then keeps its answer", () => {
    const text = paste(LONG_TEXT);
    const list = words(wordsUpTo(51));
    expect(tooLong(text, undefined)).toBeUndefined();
    expect(tooLong(list, undefined)).toBeUndefined();
    expect(tooLong(text, undefined, refusedAs(text.text))).toBe("TEXT");
    expect(tooLong(list, undefined, refusedAs(list.words))).toBe("WORDS");
  });

  it("keeps a refused link too long until the link changes, also after another way was looked at", () => {
    const refused = refusedAs(link.link);
    expect(tooLong(link, free)).toBeUndefined();
    expect(tooLong(link, free, refused)).toBe("PAGE");
    expect(tooLong(link, undefined, refused)).toBe("PAGE");
    expect(tooLong(link, ownKey, refused)).toBeUndefined();
    expect(tooLong({ ...link, otherWay: true }, free, refused)).toBeUndefined();
    expect(tooLong({ ...link, otherWay: false }, free, refused)).toBe("PAGE");
    expect(tooLong({ ...link, link: `${link.link}-part-2` }, free, refused)).toBeUndefined();
  });

  it("keeps what was refused with an own key too long, also once the key is removed", () => {
    const refused = refusedAs(link.link, true);
    expect(tooLong(link, ownKey, refused)).toBe("PAGE");
    expect(tooLong(link, free, refused)).toBe("PAGE");
    expect(tooLong(link, undefined, refused)).toBe("PAGE");
  });

  it("keeps a refused PDF too long until another file is chosen", () => {
    const draft = upload(pdfOf(100));
    const refused = refusedAs(draft.file!);
    expect(tooLong(draft, free, refused)).toBe("PDF");
    expect(tooLong(draft, ownKey, refused)).toBeUndefined();
    // The same name and size, but chosen again: another file.
    expect(tooLong(upload(pdfOf(100)), free, refused)).toBeUndefined();
  });
});

describe("waysInstead", () => {
  it("names Transcript for a long page, and Upload PDF too for a page that cannot be read (S2-AC13)", () => {
    expect(waysInstead(undefined, "PAGE")).toEqual(["PASTE"]);
    expect(waysInstead(true, undefined)).toEqual(["PASTE", "PDF"]);
    expect(waysInstead(undefined, "TEXT")).toEqual([]);
    expect(waysInstead(undefined, undefined)).toEqual([]);
  });
});

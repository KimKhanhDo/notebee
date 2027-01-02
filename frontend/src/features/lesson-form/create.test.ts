import { describe, expect, it } from "vitest";
import {
  canCreate,
  countWords,
  createRequest,
  emptyTranscript,
  freeLessonsStopped,
  longWord,
  stillMissing,
  type TranscriptDraft,
} from "./create";
import type { AiUsage } from "../../types";
import { emptyDraft, type LessonInfoDraft } from "../../lib/lessonInfo";

const info: LessonInfoDraft = { ...emptyDraft(), title: "Faces in everyday things", level: "EASY" };
const pdf = new File(["%PDF-1.4"], "faces.pdf", { type: "application/pdf" });

const other = { ...emptyTranscript(), otherWay: true };
const paste: TranscriptDraft = { ...other, tab: "PASTE", text: "Have you ever seen a face in a cloud?" };
const upload: TranscriptDraft = { ...other, tab: "PDF", file: pdf };
const words: TranscriptDraft = { ...other, tab: "NONE", words: "look forward to" };
const LINK = "https://www.bbc.co.uk/learningenglish/english/features/6-minute-english/ep-250101";
const link: TranscriptDraft = { ...emptyTranscript(), link: LINK };

describe("canCreate", () => {
  it("with a link, needs only the level and the link", () => {
    expect(canCreate({ ...emptyDraft(), level: "EASY" }, link)).toBe(true);
    expect(canCreate(emptyDraft(), link)).toBe(false);
    expect(canCreate({ ...emptyDraft(), level: "EASY" }, emptyTranscript())).toBe(false);
  });

  it("does not take text that is not a link", () => {
    expect(canCreate(info, { ...link, link: "bbc learning english" })).toBe(false);
    expect(canCreate(info, { ...link, link: "ftp://a.test/x" })).toBe(false);
  });

  it("takes a link pasted without https://", () => {
    expect(canCreate(info, { ...link, link: "www.bbc.co.uk/learningenglish" })).toBe(true);
    expect(createRequest(info, { ...link, link: " www.bbc.co.uk/learningenglish " }).body.link).toBe(
      "https://www.bbc.co.uk/learningenglish",
    );
  });

  it("uses the chosen tab, not the link, while the other ways are open", () => {
    expect(canCreate({ ...emptyDraft(), level: "EASY" }, { ...paste, link: LINK })).toBe(false); // the title is required again
    expect(canCreate(info, { ...link, otherWay: true })).toBe(false); // the Transcript tab is empty
  });

  it("is true once the title, the level and the chosen tab are filled in", () => {
    expect(canCreate(info, paste)).toBe(true);
    expect(canCreate(info, upload)).toBe(true);
    expect(canCreate(info, words)).toBe(true);
  });

  it("is false without a title or a level", () => {
    expect(canCreate({ ...info, title: "  " }, paste)).toBe(false);
    expect(canCreate({ ...info, level: "" }, paste)).toBe(false);
  });

  it("is false when the chosen tab is empty", () => {
    expect(canCreate(info, { ...paste, text: " \n " })).toBe(false);
    expect(canCreate(info, { ...upload, file: undefined })).toBe(false);
    expect(canCreate(info, { ...words, words: "\n  \n" })).toBe(false);
  });

  it("looks only at the chosen tab", () => {
    expect(canCreate(info, { ...paste, tab: "PDF" })).toBe(false);
    expect(canCreate(info, { ...upload, tab: "PASTE", text: "Some text" })).toBe(true);
  });

  it("is false while the lesson info breaks a rule", () => {
    expect(canCreate({ ...info, description: "x".repeat(151) }, paste)).toBe(false);
  });
});

describe("createRequest", () => {
  const full: LessonInfoDraft = {
    title: " Faces in everyday things ",
    description: " Why our brains find faces. ",
    level: "EASY",
    topicNames: [" Science "],
    series: " The Reading Room ",
    source: " BBC Learning English ",
    mediaUrl: " https://a.test/faces.mp3 ",
  };

  it("sends the pasted transcript with the trimmed lesson info", () => {
    expect(createRequest(full, { ...paste, text: "  Line one.\n\nLine two.  " })).toEqual({
      body: {
        title: "Faces in everyday things",
        description: "Why our brains find faces.",
        level: "EASY",
        topicNames: ["Science"],
        series: "The Reading Room",
        source: "BBC Learning English",
        media: { type: "AUDIO", url: "https://a.test/faces.mp3" },
        transcriptSource: "PASTE",
        transcriptText: "Line one.\n\nLine two.",
      },
    });
  });

  it("leaves out optional fields that are empty", () => {
    expect(createRequest(info, paste).body).toEqual({
      title: "Faces in everyday things",
      level: "EASY",
      topicNames: [],
      transcriptSource: "PASTE",
      transcriptText: "Have you ever seen a face in a cloud?",
    });
  });

  it("sends the PDF file separately", () => {
    expect(createRequest(info, upload)).toEqual({
      body: { title: "Faces in everyday things", level: "EASY", topicNames: [], transcriptSource: "PDF" },
      pdf,
    });
  });

  it("sends the word list one entry per line, without blanks or repeats", () => {
    expect(createRequest(info, { ...words, words: " look forward to \n\nget along\nLook forward to\n" }).body).toEqual({
      title: "Faces in everyday things",
      level: "EASY",
      topicNames: [],
      transcriptSource: "NONE",
      terms: ["look forward to", "get along"],
    });
  });

  it("sends the link and the level, with the empty lesson info left out", () => {
    expect(createRequest({ ...emptyDraft(), level: "MEDIUM" }, { ...link, link: ` ${LINK} ` })).toEqual({
      body: { level: "MEDIUM", topicNames: [], transcriptSource: "LINK", link: LINK },
    });
  });

  it("sends the lesson info typed with a link", () => {
    expect(createRequest(full, link).body).toMatchObject({
      title: "Faces in everyday things",
      source: "BBC Learning English",
      link: LINK,
    });
  });

  it("sends only the chosen tab", () => {
    const body = createRequest(info, {
      ...other,
      link: LINK,
      tab: "NONE",
      text: "Pasted text",
      file: pdf,
      words: "get along",
    });
    expect(body.body.link).toBeUndefined();
    expect(body.pdf).toBeUndefined();
    expect(body.body.transcriptText).toBeUndefined();
  });
});

describe("stillMissing", () => {
  const level = { ...emptyDraft(), level: "EASY" as const };

  it("with a link, asks for the link and the level", () => {
    expect(stillMissing(emptyDraft(), emptyTranscript())).toBe("Paste a link and choose a level.");
    expect(stillMissing(level, emptyTranscript())).toBe("Paste a link.");
    expect(stillMissing(emptyDraft(), link)).toBe("Choose a level.");
  });

  it("says when the text is not a link", () => {
    expect(stillMissing(level, { ...emptyTranscript(), link: "faces everywhere" })).toBe(
      "This does not look like a link.",
    );
  });

  it("with another way, asks for what the chosen way needs, then the title and the level", () => {
    expect(stillMissing(emptyDraft(), { ...other, tab: "PASTE" })).toBe(
      "Paste the transcript, add a title and choose a level.",
    );
    expect(stillMissing(emptyDraft(), { ...other, tab: "PDF" })).toBe("Choose a PDF, add a title and choose a level.");
    expect(stillMissing(level, { ...other, tab: "NONE" })).toBe("Add at least one word and add a title.");
    expect(stillMissing({ ...emptyDraft(), title: "Faces" }, paste)).toBe("Choose a level.");
  });

  it("is undefined once Create lesson can be pressed", () => {
    expect(stillMissing(level, link)).toBeUndefined();
    expect(stillMissing(info, paste)).toBeUndefined();
  });
});

describe("freeLessonsStopped", () => {
  const usage: AiUsage = {
    freeLessonsPerDay: 2,
    freeLessonsLeft: 1,
    remakesPerDay: 10,
    remakesLeft: 10,
    monthlyBudgetUsedUp: false,
  };
  const aiKey = { provider: "ANTHROPIC", maskedKey: "sk-ant-...1234", works: true } as const;

  it("names the budget before today's limit, and stops nobody with an own key (S2-AC17, S2-AC21)", () => {
    expect(freeLessonsStopped(usage)).toBeUndefined();
    expect(freeLessonsStopped({ ...usage, freeLessonsLeft: 0 })).toBe("TODAY");
    expect(freeLessonsStopped({ ...usage, monthlyBudgetUsedUp: true })).toBe("BUDGET");
    expect(freeLessonsStopped({ ...usage, freeLessonsLeft: 0, monthlyBudgetUsedUp: true })).toBe("BUDGET");
    expect(freeLessonsStopped({ ...usage, aiKey, freeLessonsLeft: 0, monthlyBudgetUsedUp: true })).toBeUndefined();
    expect(freeLessonsStopped(undefined)).toBeUndefined();
  });
});

describe("longWord", () => {
  it("names the first word or phrase over 100 characters, not counting the space around it (S2-AC24)", () => {
    expect(longWord(`get by\n  ${"a".repeat(100)}  \n`)).toBeUndefined();
    expect(longWord(`get by\n ${"b".repeat(101)}\n${"c".repeat(101)}`)).toBe("b".repeat(101));
  });
});

describe("countWords", () => {
  it("counts the words in pasted text", () => {
    expect(countWords("Hello. This is 6 Minute English.\n\nI'm Neil.")).toBe(8);
    expect(countWords("   ")).toBe(0);
  });
});

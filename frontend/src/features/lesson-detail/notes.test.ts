// S3 edit mode: the summary, grammar and study tips (screens.md, S3-4, S3-AC13).
import { describe, expect, it } from "vitest";
import type { Lesson } from "../../types";
import { emptyGrammarPoint, notesChanges, notesDraftFromLesson } from "./notes";

const lesson = {
  summary: "Mia and Jack talk about a garden.",
  grammar: [{ structure: "used to + verb", usage: "thói quen trong quá khứ", example: "I used to play." }],
  tips: ["Mẹo một.", "Mẹo hai."],
} as Lesson;

describe("notesChanges", () => {
  it("sends nothing when nothing changed", () => {
    expect(notesChanges(lesson, notesDraftFromLesson(lesson))).toEqual({});
  });

  it("sends the trimmed summary, and an empty one to clear it", () => {
    const draft = notesDraftFromLesson(lesson);
    expect(notesChanges(lesson, { ...draft, summary: "  A new summary. " })).toEqual({ summary: "A new summary." });
    expect(notesChanges(lesson, { ...draft, summary: "  " })).toEqual({ summary: "" });
    expect(notesChanges(lesson, { ...draft, summary: draft.summary + "  " })).toEqual({});
  });

  it("sends the whole grammar list when a point is edited, added or deleted; blank points are dropped", () => {
    const draft = notesDraftFromLesson(lesson);
    const added = { structure: " be used to + V-ing ", usage: "quen với", example: "I am used to it." };
    expect(notesChanges(lesson, { ...draft, grammar: [...draft.grammar, added, emptyGrammarPoint()] })).toEqual({
      grammar: [lesson.grammar[0], { ...added, structure: "be used to + V-ing" }],
    });
    expect(notesChanges(lesson, { ...draft, grammar: [] })).toEqual({ grammar: [] });
    expect(notesChanges(lesson, { ...draft, grammar: [...draft.grammar, emptyGrammarPoint()] })).toEqual({});
  });

  it("takes one study tip per line, leaving out blank lines", () => {
    const draft = notesDraftFromLesson(lesson);
    expect(draft.tips).toBe("Mẹo một.\nMẹo hai.");
    expect(notesChanges(lesson, { ...draft, tips: "Mẹo một.\n\n  Mẹo ba. \n" })).toEqual({
      tips: ["Mẹo một.", "Mẹo ba."],
    });
    expect(notesChanges(lesson, { ...draft, tips: "Mẹo một.\nMẹo hai.\n\n" })).toEqual({});
  });

  it("a lesson with no summary starts with an empty box", () => {
    const none = { ...lesson, summary: undefined, grammar: [], tips: [] };
    expect(notesDraftFromLesson(none)).toEqual({ summary: "", grammar: [], tips: "" });
    expect(notesChanges(none, notesDraftFromLesson(none))).toEqual({});
  });
});

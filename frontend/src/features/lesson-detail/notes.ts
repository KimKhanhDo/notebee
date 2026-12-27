// S3 edit mode: the summary, grammar and study tips (screens.md, S3-4, S3-AC13). Saved by
// "Done" in the same PATCH as the lesson info; they never touch the questions.
import type { UpdateLessonRequest } from "../../types";
import type { GrammarPoint, Lesson } from "../../types";

export interface NotesDraft {
  summary: string;
  grammar: GrammarPoint[];
  tips: string; // one tip per line
}

export function notesDraftFromLesson(lesson: Lesson): NotesDraft {
  return {
    summary: lesson.summary ?? "",
    grammar: lesson.grammar.map((g) => ({ ...g })),
    tips: lesson.tips.join("\n"),
  };
}

export function emptyGrammarPoint(): GrammarPoint {
  return { structure: "", usage: "", example: "" };
}

const tipLines = (tips: string) =>
  tips
    .split("\n")
    .map((t) => t.trim())
    .filter(Boolean);

// A point with all three boxes blank is left out.
function grammarPoints(points: GrammarPoint[]): GrammarPoint[] {
  return points
    .map((g) => ({ structure: g.structure.trim(), usage: g.usage.trim(), example: g.example.trim() }))
    .filter((g) => g.structure || g.usage || g.example);
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

// Only what changed. An empty summary clears it; grammar and tips go as whole lists.
export function notesChanges(lesson: Lesson, d: NotesDraft): Pick<UpdateLessonRequest, "summary" | "grammar" | "tips"> {
  const out: Pick<UpdateLessonRequest, "summary" | "grammar" | "tips"> = {};
  const summary = d.summary.trim();
  if (summary !== (lesson.summary ?? "").trim()) out.summary = summary;
  const grammar = grammarPoints(d.grammar);
  if (!same(grammar, grammarPoints(lesson.grammar))) out.grammar = grammar;
  const tips = tipLines(d.tips);
  if (!same(tips, lesson.tips)) out.tips = tips;
  return out;
}

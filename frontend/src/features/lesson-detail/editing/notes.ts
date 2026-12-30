import type { GrammarPoint, Lesson, UpdateLessonRequest } from "../../../types";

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

function grammarPoints(points: GrammarPoint[]): GrammarPoint[] {
  return points
    .map((g) => ({ structure: g.structure.trim(), usage: g.usage.trim(), example: g.example.trim() }))
    .filter((g) => g.structure || g.usage || g.example);
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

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

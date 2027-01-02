import { MAX_TERM } from "../../constants/limits";
import type { AiUsage, CreateLessonRequest, TranscriptSource } from "../../types";
import { mediaFromLink, validateInfo, type LessonInfoDraft } from "../../lib/lessonInfo";

export type OtherWay = Exclude<TranscriptSource, "LINK">;

export interface TranscriptDraft {
  link: string;
  otherWay: boolean; // "Other ways" is open: the chosen tab is used instead of the link
  tab: OtherWay;
  text: string; // Transcript tab
  file?: File; // Upload PDF tab
  words: string; // Word list tab: one word or phrase per line
}

export function emptyTranscript(): TranscriptDraft {
  return { link: "", otherWay: false, tab: "PASTE", text: "", words: "" };
}

export function sourceOf(t: TranscriptDraft): TranscriptSource {
  return t.otherWay ? t.tab : "LINK";
}

export function linkFrom(text: string): string | undefined {
  const clean = text.trim();
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(clean) ? clean : `https://${clean}`;
  try {
    const url = new URL(withScheme);
    return (url.protocol === "https:" || url.protocol === "http:") && url.hostname.includes(".")
      ? withScheme
      : undefined;
  } catch {
    return undefined;
  }
}

export function wordList(words: string): string[] {
  const byKey = new Map<string, string>(); // lower case -> first spelling
  for (const line of words.split("\n")) {
    const word = line.trim();
    const key = word.toLowerCase();
    if (word && !byKey.has(key)) byKey.set(key, word);
  }
  return [...byKey.values()];
}

export function longWord(words: string): string | undefined {
  return wordList(words).find((word) => word.length > MAX_TERM);
}

function hasTranscript(t: TranscriptDraft): boolean {
  if (!t.otherWay) return linkFrom(t.link) !== undefined;
  if (t.tab === "PASTE") return t.text.trim() !== "";
  if (t.tab === "PDF") return t.file !== undefined;
  return wordList(t.words).length > 0;
}

const WHAT_THE_WAY_NEEDS: Record<OtherWay, string> = {
  PASTE: "paste the transcript",
  PDF: "choose a PDF",
  NONE: "add at least one word",
};

// "a", "a and b", "a, b and c", as one sentence.
function sentence(parts: string[]): string {
  const text = parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}` : parts[0];
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}.`;
}

export function stillMissing(info: LessonInfoDraft, t: TranscriptDraft): string | undefined {
  if (canCreate(info, t)) return undefined;
  const parts: string[] = [];
  if (!t.otherWay) {
    if (t.link.trim() && !linkFrom(t.link))
      return info.level ? "This does not look like a link." : "This does not look like a link. Choose a level.";
    if (!t.link.trim()) parts.push("paste a link");
  } else {
    if (!hasTranscript(t)) parts.push(WHAT_THE_WAY_NEEDS[t.tab]);
    if (!info.title.trim()) parts.push("add a title");
  }
  if (!info.level) parts.push("choose a level");
  return parts.length ? sentence(parts) : undefined;
}

// The budget comes first: while it is used up, "come back tomorrow" would be untrue.
export function freeLessonsStopped(usage: AiUsage | undefined): "BUDGET" | "TODAY" | undefined {
  if (!usage || usage.aiKey) return undefined;
  if (usage.monthlyBudgetUsedUp) return "BUDGET";
  return usage.freeLessonsLeft === 0 ? "TODAY" : undefined;
}

export function countWords(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

export function canCreate(info: LessonInfoDraft, transcript: TranscriptDraft): boolean {
  const errors = validateInfo(info, { titleRequired: transcript.otherWay });
  return Object.keys(errors).length === 0 && hasTranscript(transcript);
}

// Call only when `canCreate` is true.
export function createRequest(info: LessonInfoDraft, t: TranscriptDraft): { body: CreateLessonRequest; pdf?: File } {
  if (!info.level) throw new Error("createRequest needs a level; check canCreate first");
  const optional = (s: string) => s.trim() || undefined;
  const body: CreateLessonRequest = {
    title: optional(info.title),
    description: optional(info.description),
    level: info.level,
    topicNames: info.topicNames.map((n) => n.trim()),
    series: optional(info.series),
    source: optional(info.source),
    media: mediaFromLink(info.mediaUrl),
    transcriptSource: sourceOf(t),
  };
  if (!t.otherWay) body.link = linkFrom(t.link);
  else if (t.tab === "PASTE") body.transcriptText = t.text.trim();
  else if (t.tab === "NONE") body.terms = wordList(t.words);
  for (const [key, value] of Object.entries(body)) if (value === undefined) Reflect.deleteProperty(body, key);
  return body.transcriptSource === "PDF" ? { body, pdf: t.file } : { body };
}

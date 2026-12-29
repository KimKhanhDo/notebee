// Lesson helpers shared by several features. Computed by the frontend, never stored
// (screens.md, "Worked out by the frontend, not stored").
import type { Level, Media, PartOfSpeech, TranscriptSegment, VocabEntry } from "../types";

export const LEVELS: { value: Level; label: string }[] = [
  { value: "EASY", label: "Easy" },
  { value: "MEDIUM", label: "Medium" },
  { value: "HARD", label: "Hard" },
];

export interface TextPart {
  text: string;
  bold: boolean;
}

// Splits "a **word** b" into plain and bold parts. A "**" with no partner stays as plain text.
export function parseBold(text: string): TextPart[] {
  const parts: TextPart[] = [];
  const push = (t: string, bold: boolean) => {
    if (!t) return;
    const last = parts[parts.length - 1];
    if (last && last.bold === bold) last.text += t;
    else parts.push({ text: t, bold });
  };
  let rest = text;
  for (;;) {
    const open = rest.indexOf("**");
    const close = open < 0 ? -1 : rest.indexOf("**", open + 2);
    if (close < 0) {
      push(rest, false);
      return parts;
    }
    push(rest.slice(0, open), false);
    push(rest.slice(open + 2, close), true);
    rest = rest.slice(close + 2);
  }
}

// The S3 summary and transcript are plain text; every vocabulary term found in them is bold
// (screens.md, "Worked out by the frontend, not stored").
export function boldTerms(text: string, terms: string[]): TextPart[] {
  const found: { start: number; end: number }[] = [];
  for (const term of terms) {
    if (!term.trim()) continue;
    for (const m of text.matchAll(termPattern(term))) found.push({ start: m.index, end: m.index + m[0].length });
  }
  // Earliest first, the longer one first when two start together; overlaps are skipped.
  found.sort((a, b) => a.start - b.start || b.end - a.end);
  const parts: TextPart[] = [];
  let at = 0;
  for (const { start, end } of found) {
    if (start < at) continue;
    if (start > at) parts.push({ text: text.slice(at, start), bold: false });
    parts.push({ text: text.slice(start, end), bold: true });
    at = end;
  }
  if (at < text.length) parts.push({ text: text.slice(at), bold: false });
  return parts;
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// The term as a whole word or phrase, any case, each word in any of its regular forms.
function termPattern(term: string): RegExp {
  const words = term
    .trim()
    .split(/\s+/)
    .map((w) => `(?:${regularForms(w.toLowerCase()).map(escapeRe).join("|")})`);
  return new RegExp(`(?<![A-Za-z])${words.join("\\s+")}(?![A-Za-z])`, "gi");
}

// look: looks, looked, looking. organise: organised, organising. carry: carries, carried. stop: stopped, stopping.
function regularForms(w: string): string[] {
  const forms = [w, `${w}s`, `${w}ed`, `${w}ing`];
  if (/(s|x|z|ch|sh|o)$/.test(w)) forms.push(`${w}es`);
  if (w.endsWith("e")) forms.push(`${w}d`, `${w.slice(0, -1)}ing`);
  if (/[^aeiou]y$/.test(w)) forms.push(`${w.slice(0, -1)}ies`, `${w.slice(0, -1)}ied`);
  if (/[^aeiou][aeiou][b-df-hj-np-tvz]$/.test(w)) forms.push(`${w}${w.at(-1)}ed`, `${w}${w.at(-1)}ing`);
  return forms.sort((a, b) => b.length - a.length); // longest first, so "looking" wins over "look"
}

// A lesson is a dialogue if its segments have a speaker, otherwise a reading.
export function isDialogue(transcript: TranscriptSegment[]): boolean {
  return transcript.some((s) => !!s.speaker);
}

export interface VocabGroup {
  name: string;
  entries: VocabEntry[];
}

// Words sorted by `order`, grouped by `groupName` in the order each group first appears.
export function groupVocab(vocab: VocabEntry[]): VocabGroup[] {
  const groups = new Map<string, VocabEntry[]>();
  for (const v of [...vocab].sort((a, b) => a.order - b.order)) {
    const list = groups.get(v.groupName);
    if (list) list.push(v);
    else groups.set(v.groupName, [v]);
  }
  return [...groups].map(([name, entries]) => ({ name, entries }));
}

// Word type (part-of-speech) labels, in English as in an English-English dictionary, so the
// learner gets used to them. Everything else that helps the learner stays in the native language.
const PART_OF_SPEECH_LABELS: Record<PartOfSpeech, string> = {
  NOUN: "Noun",
  VERB: "Verb",
  ADJECTIVE: "Adjective",
  ADVERB: "Adverb",
  NOUN_PHRASE: "Noun phrase",
  VERB_PHRASE: "Verb phrase",
  PHRASAL_VERB: "Phrasal verb",
  IDIOM: "Idiom",
  EXPRESSION: "Expression",
};

const isPartOfSpeech = (key: string): key is PartOfSpeech => key in PART_OF_SPEECH_LABELS;
export const PARTS_OF_SPEECH = Object.keys(PART_OF_SPEECH_LABELS).filter(isPartOfSpeech);

export function partOfSpeechLabel(pos: PartOfSpeech): string {
  return PART_OF_SPEECH_LABELS[pos];
}

// The embed URL for a YouTube watch, short or embed link; undefined if no video id is found.
export function youtubeEmbedUrl(url: string): string | undefined {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return undefined;
  }
  const host = u.hostname.replace(/^(www\.|m\.)/, "");
  let id: string | null = null;
  if (host === "youtu.be") id = u.pathname.slice(1).split("/")[0];
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    if (u.pathname === "/watch") id = u.searchParams.get("v");
    else id = u.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)/)?.[1] ?? null;
  }
  return id ? `https://www.youtube.com/embed/${encodeURIComponent(id)}` : undefined;
}

export type PlayerSource =
  { kind: "youtube"; src: string } | { kind: "audio"; src: string } | { kind: "link"; href: string };

// How to play the lesson media: a YouTube embed, an <audio> element, or a plain link if the YouTube URL is not usable.
export function playerSource(media: Media): PlayerSource {
  if (media.type === "AUDIO") return { kind: "audio", src: media.url };
  const src = youtubeEmbedUrl(media.url);
  return src ? { kind: "youtube", src } : { kind: "link", href: media.url };
}

// The source is a name ("BBC Learning English") or a link. A link shows its host name.
export function sourceDisplay(source: string): { text: string; href?: string } {
  try {
    const u = new URL(source);
    if (u.protocol === "http:" || u.protocol === "https:")
      return { text: u.hostname.replace(/^www\./, ""), href: source };
  } catch {
    // not a URL: a name
  }
  return { text: source };
}

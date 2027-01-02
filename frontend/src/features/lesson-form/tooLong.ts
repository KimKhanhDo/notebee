import {
  MAX_PDF_BYTES,
  MAX_TEXT_LENGTH,
  MAX_TEXT_LENGTH_OWN_KEY,
  MAX_WORD_LIST,
  MAX_WORD_LIST_OWN_KEY,
} from "../../constants/limits";
import type { AiUsage, TranscriptSource } from "../../types";
import { sourceOf, wordList, type OtherWay, type TranscriptDraft } from "./create";

export type TooLong = "TEXT" | "WORDS" | "PAGE" | "PDF" | "PDF_FILE"; // PDF_FILE: over 10 MB

// What the server called too long, and whether the usage showed an own key when it was sent.
export interface Refused {
  content: string | File;
  ownKey: boolean;
}

const REFUSED_AS: Record<TranscriptSource, TooLong> = { LINK: "PAGE", PASTE: "TEXT", PDF: "PDF", NONE: "WORDS" };

function contentOf(t: TranscriptDraft): string | File | undefined {
  return { LINK: t.link, PASTE: t.text, PDF: t.file, NONE: t.words }[sourceOf(t)];
}

// What to keep should the server call this too long.
export function asSent(t: TranscriptDraft, usage: AiUsage | undefined): Refused | undefined {
  const content = contentOf(t);
  return content === undefined ? undefined : { content, ownKey: !!usage?.aiKey };
}

export function limitsFor(usage: AiUsage | undefined) {
  return usage?.aiKey
    ? { characters: MAX_TEXT_LENGTH_OWN_KEY, words: MAX_WORD_LIST_OWN_KEY }
    : { characters: MAX_TEXT_LENGTH, words: MAX_WORD_LIST };
}

export function tooLong(t: TranscriptDraft, usage: AiUsage | undefined, refused?: Refused): TooLong | undefined {
  const source = sourceOf(t);
  if (source === "PDF" && t.file && t.file.size > MAX_PDF_BYTES) return "PDF_FILE";
  const { characters, words } = limitsFor(usage);
  // While the usage is unknown there may be a key, so the server decides.
  if (usage && source === "PASTE" && t.text.trim().length > characters) return "TEXT";
  if (usage && source === "NONE" && wordList(t.words).length > words) return "WORDS";
  return refused && stillRefused(t, usage, refused) ? REFUSED_AS[source] : undefined;
}

// A key added since the refusal raises the limit, so the server may take it now.
function stillRefused(t: TranscriptDraft, usage: AiUsage | undefined, refused: Refused): boolean {
  if (usage?.aiKey && !refused.ownKey) return false;
  return contentOf(t) === refused.content;
}

// The other ways to outline: the ones a message about the link names.
export function waysInstead(unreadable: boolean | undefined, found: TooLong | undefined): OtherWay[] {
  if (unreadable) return ["PASTE", "PDF"];
  return found === "PAGE" ? ["PASTE"] : [];
}

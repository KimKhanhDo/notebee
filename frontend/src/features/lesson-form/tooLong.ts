import { MAX_PDF_BYTES, MAX_TEXT_LENGTH, MAX_WORD_LIST } from "../../constants/limits";
import type { AiUsage, TranscriptSource } from "../../types";
import { sourceOf, wordList, type OtherWay, type TranscriptDraft } from "./create";

export type TooLong = "TEXT" | "WORDS" | "PAGE" | "PDF" | "PDF_FILE"; // PDF_FILE: over 10 MB
export type Refused = string | File; // what the server called too long

const REFUSED_AS: Record<TranscriptSource, TooLong> = { LINK: "PAGE", PASTE: "TEXT", PDF: "PDF", NONE: "WORDS" };

export function contentOf(t: TranscriptDraft): Refused | undefined {
  return { LINK: t.link, PASTE: t.text, PDF: t.file, NONE: t.words }[sourceOf(t)];
}

export function tooLong(t: TranscriptDraft, usage: AiUsage | undefined, refused?: Refused): TooLong | undefined {
  const source = sourceOf(t);
  if (source === "PDF" && t.file && t.file.size > MAX_PDF_BYTES) return "PDF_FILE";
  if (usage?.aiKey) return undefined;
  // While the usage is unknown there may be a key, so the server decides.
  if (usage && source === "PASTE" && t.text.trim().length > MAX_TEXT_LENGTH) return "TEXT";
  if (usage && source === "NONE" && wordList(t.words).length > MAX_WORD_LIST) return "WORDS";
  return refused !== undefined && contentOf(t) === refused ? REFUSED_AS[source] : undefined;
}

// The other ways to outline: the ones a message about the link names.
export function waysInstead(unreadable: boolean | undefined, found: TooLong | undefined): OtherWay[] {
  if (unreadable) return ["PASTE", "PDF"];
  return found === "PAGE" ? ["PASTE"] : [];
}

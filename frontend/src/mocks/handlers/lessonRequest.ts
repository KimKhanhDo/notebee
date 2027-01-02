import {
  MAX_DESCRIPTION,
  MAX_DETAIL,
  MAX_GRAMMAR_POINTS,
  MAX_LINK,
  MAX_NAME,
  MAX_PDF_BYTES,
  MAX_SUMMARY,
  MAX_TERM,
  MAX_TEXT_LENGTH,
  MAX_TEXT_LENGTH_OWN_KEY,
  MAX_TIPS,
  MAX_TITLE,
  MAX_TOPICS,
  MAX_WORD_LIST,
  MAX_WORD_LIST_OWN_KEY,
} from "../../constants/limits";
import { LEVELS } from "../../lib/levels";
import type { CreateLessonRequest, UpdateLessonRequest } from "../../types";
import { badRequest, error, titleRequired, tooLongText } from "./answers";

interface Upload {
  body: CreateLessonRequest;
  pdf?: { name?: string; size?: number };
}

async function readUpload(request: Request): Promise<Upload | Response> {
  if (!request.headers.get("content-type")?.includes("multipart/form-data"))
    return { body: (await request.json()) as CreateLessonRequest };
  const form = await request.formData();
  const data = form.get("data");
  if (typeof data !== "string") return badRequest("Lesson data is missing");
  const file = form.get("file");
  if (!file) return badRequest("PDF file is missing");
  // Under the tests' jsdom, Node's File arrives as text: a PDF with no name or size.
  return { body: JSON.parse(data) as CreateLessonRequest, pdf: typeof file === "string" ? {} : file };
}

export function badLevel(level: string | undefined): Response | undefined {
  if (level === undefined || LEVELS.some((l) => l.value === level)) return undefined;
  return badRequest("level must be EASY, MEDIUM or HARD");
}

// The checks that creating and changing a lesson share. A field that is left out passes.
export function badInfo(info: UpdateLessonRequest): Response | undefined {
  const { level, title, description, topicNames = [], series, source, media, summary, grammar = [], tips = [] } = info;
  const refused = badLevel(level);
  if (refused) return refused;
  if (topicNames.length > MAX_TOPICS) return badRequest(`At most ${MAX_TOPICS} topics`);
  if (grammar.length > MAX_GRAMMAR_POINTS) return badRequest(`At most ${MAX_GRAMMAR_POINTS} grammar points`);
  if (tips.length > MAX_TIPS) return badRequest(`At most ${MAX_TIPS} study tips`);
  return tooLongText([
    ["Title", MAX_TITLE, title],
    ["Description", MAX_DESCRIPTION, description],
    ["A topic or series", MAX_NAME, series, ...topicNames],
    ["A source or media link", MAX_LINK, source, media?.url],
    ["Summary", MAX_SUMMARY, summary],
    ["A study tip", MAX_DETAIL, ...tips],
    ["A field of a grammar point", MAX_DETAIL, ...grammar.flatMap((g) => [g.structure, g.usage, g.example])],
  ]);
}

// What only a new lesson has.
function badSource({ link, terms = [] }: CreateLessonRequest): Response | undefined {
  return tooLongText([
    ["Link", MAX_LINK, link],
    ["A word or phrase", MAX_TERM, ...terms],
  ]);
}

function missingField({ body, pdf }: Upload): Response | undefined {
  const { level, topicNames, transcriptSource } = body;
  if (!level || !topicNames) return badRequest("level and topicNames are required");
  const source = { LINK: body.link?.trim(), PASTE: body.transcriptText?.trim(), PDF: pdf, NONE: body.terms?.length };
  if (!source[transcriptSource]) return badRequest("The link, transcript, PDF or word list is missing");
  if (transcriptSource !== "LINK" && !body.title?.trim()) return titleRequired();
  return undefined;
}

// "unreadable" and "too-long" in a link or a file name stand for such a page or PDF, so S2 can be tried.
function unreadable({ body, pdf }: Upload, linkFails: boolean): Response | undefined {
  if (body.transcriptSource === "LINK" && (linkFails || body.link!.includes("unreadable")))
    return error("PAGE_NOT_READABLE", "Could not read this page.");
  if (pdf?.name?.includes("unreadable")) return error("PDF_NOT_READABLE", "This PDF has no text in it.");
  return undefined;
}

// "too-long" in a link or a file name stands for a page or PDF over the free limit, and
// "too-long-for-a-key" for one over the own key's limit too.
function tooLarge({ body, pdf }: Upload, ownKey: boolean): Response | undefined {
  if ((pdf?.size ?? 0) > MAX_PDF_BYTES) return error("FILE_TOO_LARGE", "The PDF is over 10 MB.");
  const maxText = ownKey ? MAX_TEXT_LENGTH_OWN_KEY : MAX_TEXT_LENGTH;
  const maxWords = ownKey ? MAX_WORD_LIST_OWN_KEY : MAX_WORD_LIST;
  const marker = ownKey ? "too-long-for-a-key" : "too-long";
  const longSource = [body.link, pdf?.name].some((name) => name?.includes(marker));
  if (longSource || (body.transcriptText?.length ?? 0) > maxText)
    return error("TEXT_TOO_LONG", `The text is over ${maxText.toLocaleString("en-AU")} characters.`);
  if ((body.terms?.length ?? 0) > maxWords) return error("TOO_MANY_WORDS", `The list is over ${maxWords} words.`);
  return undefined;
}

export async function readLessonRequest(
  request: Request,
  { linkFails, ownKey }: { linkFails: boolean; ownKey: boolean },
): Promise<CreateLessonRequest | Response> {
  const upload = await readUpload(request);
  if (upload instanceof Response) return upload;
  return (
    missingField(upload) ??
    badInfo(upload.body) ??
    badSource(upload.body) ??
    unreadable(upload, linkFails) ??
    tooLarge(upload, ownKey) ??
    upload.body
  );
}

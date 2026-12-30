import type { CreateLessonRequest, VocabEntry } from "../types";
import type { StoredLesson } from "./db";
import { newId } from "./db";
import { fixtures } from "./fixtures";
import { MAX_DESCRIPTION } from "../constants/limits";
import { escapeRegExp } from "../lib/escapeRegExp";

export type Notes = Pick<StoredLesson, "description" | "transcript" | "summary" | "vocab" | "grammar" | "tips">;

const MAX_WORDS = 6;
const MIN_WORD_LENGTH = 7;
const PDF_LESSON_ID = "les_002"; // "Faces in everyday things"

const sentencesOf = (text: string) =>
  text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
const wordRe = (term: string) => new RegExp(`\\b(${escapeRegExp(term)})\\b`, "i");

function vocabEntry(term: string, order: number, at: string, fields: Partial<VocabEntry>): VocabEntry {
  return {
    id: newId("voc"),
    term,
    partOfSpeech: "EXPRESSION",
    meaning: "(nghĩa mẫu)",
    exampleExtra: `(mock example with ${term})`,
    groupName: "Words from the lesson",
    fromSource: false,
    order,
    createdAt: at,
    updatedAt: at,
    ...fields,
  };
}

function pickWords(text: string): string[] {
  const words = [...new Set((text.match(/[A-Za-z]+/g) ?? []).map((w) => w.toLowerCase()))].filter(
    (w) => w.length >= MIN_WORD_LENGTH,
  );
  const longest = new Set([...words].sort((a, b) => b.length - a.length).slice(0, MAX_WORDS));
  return words.filter((w) => longest.has(w));
}

function shorten(text: string, max: number): string {
  if (text.length <= max) return text;
  const room = text.slice(0, max - 3);
  const space = room.lastIndexOf(" ");
  return (space > 0 ? room.slice(0, space) : room).replace(/[,;:]$/, "") + "...";
}

function fromPaste(body: CreateLessonRequest, at: string): Notes {
  const text = body.transcriptText ?? "";
  const paragraphs = text
    .split(/\n\s*\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  const sentences = sentencesOf(text);
  const terms = pickWords(text);
  const opening = sentences.slice(0, 2).join(" ");
  const missing = terms.filter((t) => !wordRe(t).test(opening));
  const summary = opening + (missing.length ? ` It also uses ${missing.join(", ")}.` : "");
  return {
    description: sentences[0] && shorten(sentences[0], MAX_DESCRIPTION),
    transcript: paragraphs.map((p, i) => ({ order: i + 1, text: p })),
    summary,
    vocab: terms.map((term, i) =>
      vocabEntry(term, i + 1, at, { exampleFromLesson: sentences.find((s) => wordRe(term).test(s)) }),
    ),
    grammar: [],
    tips: ["Đọc to từng câu trong transcript, rồi tự đặt một câu mới với mỗi từ in đậm."],
  };
}

const facesLesson = () => structuredClone(fixtures.find((f) => f.lesson.id === PDF_LESSON_ID)!.lesson);

function fromPdf(at: string): Notes {
  const copy = facesLesson();
  return {
    transcript: copy.transcript,
    summary: copy.summary,
    vocab: copy.vocab.map((v) => ({ ...v, id: newId("voc"), createdAt: at, updatedAt: at })),
    grammar: copy.grammar,
    tips: copy.tips,
  };
}

function fromWords(body: CreateLessonRequest, at: string): Notes {
  const terms = (body.terms ?? []).map((s) => s.trim()).filter(Boolean);
  return {
    transcript: [],
    vocab: terms.map((term, i) => vocabEntry(term, i + 1, at, { meaning: "(nghĩa mẫu)", groupName: "My words" })),
    grammar: [],
    tips: [],
  };
}

export interface PageInfo {
  title: string;
  description?: string;
  series?: string;
  source: string;
  media?: StoredLesson["media"];
  topicNames: string[];
}

export function mockPageInfo(link: string): PageInfo {
  const faces = facesLesson();
  return {
    title: faces.title,
    description: faces.description,
    series: faces.series,
    source: link,
    media: faces.media,
    topicNames: [...faces.topics.map((t) => t.name), "Psychology"], // "Psychology" is not an existing topic
  };
}

export function mockNotes(body: CreateLessonRequest, at: string): Notes {
  if (body.transcriptSource === "LINK") return fromPdf(at);
  if (body.transcriptSource === "PASTE") return fromPaste(body, at);
  if (body.transcriptSource === "PDF") return fromPdf(at);
  return fromWords(body, at);
}

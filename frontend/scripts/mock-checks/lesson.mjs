import { norm, US_SPELLING, VI } from "./text.mjs";

const STATUSES = ["GENERATING_QUIZ", "READY", "FAILED"];
const LEVELS = ["EASY", "MEDIUM", "HARD"];
const SOURCES = ["PASTE", "PDF", "NONE"];

export function checkLesson(lesson, raw, err) {
  checkFields(lesson, err);
  checkTranscriptSource(lesson, err);
  if (lesson.description !== undefined) checkDescription(lesson.description, err);
  if (raw) checkSegments(lesson.transcript, raw, err);
}

function checkFields(lesson, err) {
  if (!STATUSES.includes(lesson.status)) err("lesson", `invalid status: ${lesson.status}`);
  if (!LEVELS.includes(lesson.level)) err("lesson", `invalid level: ${lesson.level}`);
  if (!SOURCES.includes(lesson.transcriptSource)) err("lesson", `invalid transcriptSource`);
  if (lesson.topics.length > 5) err("lesson", "more than 5 topics");
}

function checkTranscriptSource({ transcriptSource, transcript, summary }, err) {
  const isNone = transcriptSource === "NONE";
  if (isNone && (transcript.length || summary)) err("lesson", "NONE but has transcript/summary");
  if (!isNone && !transcript.length) err("lesson", "missing transcript");
}

function checkDescription(description, err) {
  if (!description.trim()) err("description", "empty");
  if (description.length > 150) err("description", `${description.length} characters (max 150)`);
  if (VI.test(description)) err("description", "contains Vietnamese");
  if (US_SPELLING.test(description)) err("description", "American spelling");
  if (description.includes(String.fromCharCode(0x2014))) err("description", "contains an em dash");
}

function checkSegments(transcript, raw, err) {
  const source = norm(raw);
  for (const s of transcript)
    if (!source.includes(norm(s.text))) err(`segment ${s.order}`, "does not match the source text");
}

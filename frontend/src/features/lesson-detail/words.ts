import type { VocabEntry, VocabInput } from "../../types";

// "3 words" beside a group's name (S3). Worked out by the frontend, never stored.
export const wordCount = (n: number) => `${n} ${n === 1 ? "word" : "words"}`;

// The S3 notice for words whose questions are stale or missing (S3-AC10): it names 3 words or
// fewer, so the owner knows which, and counts more. `total` is how many there are; when some of
// them have no name to hand (an out-of-date lesson), it counts.
export function notInQuiz(terms: string[], total = terms.length) {
  const n = terms.length;
  if (n !== total || n > 3) return `${total} ${total === 1 ? "word is" : "words are"} not in the quiz yet.`;
  const quoted = terms.map((t) => `"${t}"`);
  const names = n === 1 ? quoted[0] : `${quoted.slice(0, -1).join(", ")} and ${quoted[n - 1]}`;
  return `${names} ${n === 1 ? "is" : "are"} not in the quiz yet.`;
}

// Only the fields that changed, so an unchanged word keeps its questions.
export function wordChanges(word: VocabEntry, input: VocabInput): Partial<VocabInput> {
  const out: Partial<VocabInput> = {};
  for (const key of ["term", "partOfSpeech", "meaning", "exampleExtra", "groupName"] as const)
    if (input[key] !== word[key]) Object.assign(out, { [key]: input[key] });
  if ((input.exampleFromLesson ?? "") !== (word.exampleFromLesson ?? ""))
    out.exampleFromLesson = input.exampleFromLesson ?? "";
  return out;
}

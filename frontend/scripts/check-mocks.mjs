import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { checkLesson } from "./mock-checks/lesson.mjs";
import { checkQuestions } from "./mock-checks/questions.mjs";
import { checkRuns } from "./mock-checks/runs.mjs";
import { checkVocab } from "./mock-checks/vocab.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "src", "mocks");
const DATA = join(root, "data");
const RAW = join(root, "raw");

let errors = 0;
const err = (f, msg) => {
  errors++;
  console.log(`  ✗ ${f}: ${msg}`);
};

function readRaw(file) {
  const slug = file.replace(/^lesson-/, "").replace(/\.json$/, "");
  const path = join(RAW, `${slug}.txt`);
  return existsSync(path) ? readFileSync(path, "utf8") : null;
}

function totals({ lesson, questions, sessions, attempts }) {
  const speakers = [...new Set(lesson.transcript.map((s) => s.speaker).filter(Boolean))];
  const fromSource = lesson.vocab.filter((v) => v.fromSource).length;
  const parts = [
    lesson.status,
    `${lesson.vocab.length} words (${fromSource} fromSource)`,
    `${questions.length} questions`,
    `${(sessions ?? []).length} sessions`,
    `${attempts.length} attempts`,
    `${lesson.transcript.length} segments`,
  ];
  if (speakers.length) parts.push(`speakers: ${speakers.join(", ")}`);
  return parts.join(" · ");
}

for (const file of readdirSync(DATA).filter((f) => f.endsWith(".json"))) {
  console.log(`\n${file}`);
  const data = JSON.parse(readFileSync(join(DATA, file), "utf8"));
  const raw = readRaw(file);
  checkLesson(data.lesson, raw, err);
  checkVocab(data.lesson, raw, err);
  checkQuestions(data.lesson, data.questions, err);
  checkRuns(data, err);
  console.log(`  ${totals(data)}`);
}

console.log(errors ? `\n${errors} errors` : "\nNo errors");
process.exit(errors ? 1 : 0);

// Runs in the page, not in the test: Vite serves this file and helpers.ts imports it there. It gives
// the mock API the data, the person, the failure or the never-ending request that a picture needs.
import { delay, http, HttpResponse } from "msw";
import { network } from "virtual:msw";
import { createDb, FRIEND, STRANGER, type MockDb } from "../src/mocks/db";
import { mockQuestionsFor } from "../src/mocks/generate";
import { createHandlers, type HandlerOptions } from "../src/mocks/handlers";

const GARDEN = "les_001";
const FACES = "les_002"; // the audio lesson, whose first quiz failed
const PHRASAL = "les_003";

export interface Failure {
  method: "get" | "post";
  path: string;
  // 500: the app answers with an error. offline: no answer. never: still waiting.
  // empty: an answer with nothing in it, which breaks the page that reads it.
  how: "500" | "offline" | "never" | "empty";
}

export interface Scene {
  person?: "friend" | "stranger"; // who "Sign in with Google" signs in; Kim when absent
  data?: (keyof typeof CHANGES)[];
  fail?: Failure[];
  options?: HandlerOptions;
}

// Three seconds of silence, so the audio player loads without anything from outside.
function silence(): string {
  const samples = 24_000; // 8000 a second
  const bytes = new Uint8Array(44 + samples).fill(128);
  const view = new DataView(bytes.buffer);
  const text = (at: number, s: string) => bytes.set(new TextEncoder().encode(s), at);
  text(0, "RIFF");
  view.setUint32(4, 36 + samples, true);
  text(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, 8000, true);
  view.setUint32(28, 8000, true);
  view.setUint16(32, 1, true);
  view.setUint16(34, 8, true);
  text(36, "data");
  view.setUint32(40, samples, true);
  return `data:audio/wav;base64,${btoa(String.fromCharCode(...bytes))}`;
}

const lesson = (db: MockDb, id: string) => db.lessons.find((l) => l.id === id)!;

const CHANGES = {
  audioReady(db: MockDb) {
    const faces = lesson(db, FACES);
    faces.status = "READY";
    db.questions.push(...faces.vocab.flatMap((v) => mockQuestionsFor(v, faces)));
  },
  brokenAudio(db: MockDb) {
    lesson(db, FACES).media = { type: "AUDIO", url: "data:audio/wav;base64,AAAA" };
  },
  generating(db: MockDb) {
    lesson(db, FACES).status = "GENERATING_QUIZ";
  },
  staleWord(db: MockDb) {
    const word = lesson(db, GARDEN).vocab[0].id;
    for (const q of db.questions) if (q.vocabId === word) q.stale = true;
  },
  emptyLibrary(db: MockDb) {
    db.lessons = [];
  },
  // 19 lessons, so there are 3 pages.
  manyLessons(db: MockDb) {
    const originals = [...db.lessons];
    for (let i = 0; i < 16; i++) {
      const from = originals[i % originals.length];
      db.lessons.push({
        ...from,
        id: `les_copy_${i}`,
        title: `${from.title}, part ${Math.floor(i / originals.length) + 2}`,
        createdAt: new Date(Date.parse("2026-10-30T00:00:00Z") - i * 86_400_000).toISOString(),
      });
    }
  },
  // Nothing to continue, no mistakes, and a finished run on each of the last 3 days.
  welcomeBack(db: MockDb) {
    const run = db.sessions.find((s) => s.lessonId === GARDEN)!;
    const answers = db.attempts.filter((a) => a.sessionId === run.id);
    db.sessions = db.sessions.filter((s) => s.lessonId !== PHRASAL);
    db.attempts = [];
    for (const day of ["23", "24", "25"]) {
      const sessionId = `ses_day_${day}`;
      db.sessions.push({ ...run, id: sessionId });
      db.attempts.push(
        ...answers.map((a) => ({
          ...a,
          id: `${a.id}_${day}`,
          sessionId,
          correct: true,
          answeredAt: `2026-11-${day}T08:00:00.000Z`,
        })),
      );
    }
    db.sessions = db.sessions.filter((s) => s.id !== run.id);
  },
};

export async function swap({ person, data = [], fail = [], options = {} }: Scene) {
  const db = createDb();
  db.signedInId = undefined;
  const faces = lesson(db, FACES);
  faces.media = { type: "AUDIO", url: silence() };
  for (const change of data) CHANGES[change](db);

  const failures = fail.map(({ method, path, how }) =>
    http[method](path, async () => {
      if (how === "never") await delay("infinite");
      if (how === "offline") return HttpResponse.error();
      if (how === "empty") return HttpResponse.json({});
      return HttpResponse.json({ message: "The server is not answering. Try again in a moment." }, { status: 500 });
    }),
  );
  const googleAccount = person && { friend: FRIEND, stranger: STRANGER }[person];
  network.configure({ handlers: [...failures, ...createHandlers(db, "", { ...options, googleAccount })] });
  // In development, new handlers switch the mock off: switch it on again.
  await network.enable();
}

// MSW handlers for the API in docs/api-contract.md, backed by an in-memory MockDb.
// They should behave like the real backend (P4) so the frontend needs no changes.
import { delay, http, HttpResponse } from "msw";
import { API_PATHS } from "../constants/apiPaths";
import { HTTP_STATUS } from "../constants/http";
import { MAX_DESCRIPTION, MAX_TOPICS } from "../constants/limits";
import { isQuizMode } from "../features/quiz/modes";
import { pickQuestions } from "../features/quiz/select";
import type {
  ApiError,
  Attempt,
  CreateAttemptRequest,
  CreateLessonRequest,
  Dashboard,
  GenerateQuizResponse,
  Lesson,
  LessonSummary,
  Question,
  QuizMode,
  QuizRun,
  ResumedQuizRun,
  ReviewRun,
  RunAnswer,
  ReviewWordCounts,
  SignedInPerson,
  StartQuizRequest,
  StartReviewRequest,
  Topic,
  UpdateLessonRequest,
  VocabEntry,
  VocabInput,
} from "../types";
import {
  allTopics,
  createDb,
  findLesson,
  findVocabOwner,
  KIM,
  type MockDb,
  moveDatesToToday,
  newId,
  now,
  resolveTopics,
  signedIn,
  type StoredLesson,
  type StoredSession,
  toLesson,
  toSummary,
  vocabNeedingQuestions,
} from "./db";
import { mockQuestionsFor } from "./generate";
import { mockNotes, mockPageInfo } from "./notes";
import { dashboard, isTimeZone } from "./dashboard";
import { drawReview, isReviewChoice, reviewWordCounts } from "./review";
import { wasCancelled } from "./cancel";

// Plain Response, so the handler's typed body stays the success DTO.
const error = (status: number, message: string) => Response.json({ message } satisfies ApiError, { status });
const notFound = (what: string) => error(HTTP_STATUS.NOT_FOUND, `${what} not found`);
const badRequest = (message: string) => error(HTTP_STATUS.BAD_REQUEST, message);
export const INVITE_ONLY = "This app is invite only. Ask admin for an invite.";
const notOwner = () => error(HTTP_STATUS.FORBIDDEN, "Only the lesson owner can change this lesson.");
const has = (text: string | undefined, q: string) => !!text && text.toLowerCase().includes(q);

// Draws a run with the question selection function, using the learner's past answers on the
// lesson's words (from any run), so the history follows a word whose questions were made again.
function drawRun(db: MockDb, lesson: StoredLesson, mode: QuizMode, userId: string): Question[] {
  const vocabIds = new Set(lesson.vocab.map((v) => v.id));
  return pickQuestions({
    vocabIds: [...vocabIds],
    questions: db.questions.filter((q) => vocabIds.has(q.vocabId)),
    attempts: db.attempts.filter((a) => a.userId === userId && vocabIds.has(a.vocabId)),
    kind: mode,
  });
}

// Topics that fit the page, kept only when the owner already has them (never created).
function suggestTopics(db: MockDb, names: string[], ownerId: string): string[] {
  const existing = new Set(allTopics(db, ownerId).map((t) => t.name.toLowerCase()));
  return names.filter((n) => existing.has(n.toLowerCase())).slice(0, MAX_TOPICS);
}

// With a link, every lesson info field the owner left empty is filled in from the page;
// anything the owner sent is kept as sent. The level is always the owner's.
function lessonFromRequest(db: MockDb, body: CreateLessonRequest, ownerId: string): StoredLesson {
  const t = now();
  const notes = mockNotes(body, t); // stand-in for AI call 1
  const page = body.transcriptSource === "LINK" ? mockPageInfo(body.link!.trim()) : undefined;
  const topicNames =
    page && body.topicNames.length === 0 ? suggestTopics(db, page.topicNames, ownerId) : body.topicNames;
  return {
    id: newId("les"),
    ownerId,
    title: body.title?.trim() || page?.title || "",
    level: body.level,
    topics: resolveTopics(db, topicNames, ownerId),
    series: body.series?.trim() || page?.series,
    source: body.source?.trim() || page?.source,
    media: body.media ?? page?.media,
    nativeLanguage: "vi",
    status: "GENERATING_QUIZ", // AI call 2 starts straight after the notes
    transcriptSource: body.transcriptSource,
    ...notes,
    description: body.description?.trim() || page?.description || notes.description, // the owner's own wins
    createdAt: t,
    updatedAt: t,
  };
}

export interface HandlerOptions {
  notesDelayMs?: number; // how long "Create lesson" takes; the browser uses a few seconds, tests 0
  quizDelayMs?: number; // how long making questions (AI call 2) takes
  quizFails?: boolean; // making questions always fails, for tests
  linkFails?: boolean; // no lesson page can be read, for tests
  googleAccount?: string; // the account the mock Google sign-in returns; Kim by default
}

// Stand-in for AI call 2: questions for every word with no fresh question. The first question
// bank moves the lesson to GENERATING_QUIZ, then READY, or FAILED with its notes kept. A READY
// lesson stays READY while its changed words get questions (screens.md, "Lesson status").
// Answers the ids of the words that got questions, or undefined when it failed.
async function makeQuestions(
  db: MockDb,
  lesson: StoredLesson,
  { quizDelayMs = 1200, quizFails = false }: HandlerOptions,
): Promise<string[] | undefined> {
  if (lesson.status !== "READY") lesson.status = "GENERATING_QUIZ";
  await delay(quizDelayMs);
  if (quizFails) {
    if (lesson.status !== "READY") {
      lesson.status = "FAILED";
      lesson.updatedAt = now();
    }
    return undefined;
  }
  const ids = vocabNeedingQuestions(db, lesson);
  const idSet = new Set(ids);
  db.questions = db.questions.filter((q) => !idSet.has(q.vocabId)); // drop stale ones
  for (const v of lesson.vocab) if (idSet.has(v.id)) db.questions.push(...mockQuestionsFor(v, lesson));
  lesson.status = "READY";
  lesson.updatedAt = now();
  return ids;
}

// base is "" in the browser (same origin); tests pass an absolute URL because Node has no origin.
export function createHandlers(db: MockDb = createDb(), base = "", options: HandlerOptions = {}) {
  const { notesDelayMs = 0, linkFails = false } = options;
  // Every handler below runs for an invited person only (the first handler refuses anyone else).
  const me = () => signedIn(db)!;
  const owns = (lesson: StoredLesson) => lesson.ownerId === me().id;
  return [
    // Signing in stands in for Google until P4: the account comes from `googleAccount`.
    // Only an account on the invite list gets a session.
    http.post(`${base}${API_PATHS.signIn}`, async () => {
      await delay();
      const person = db.people.find((p) => p.id === (options.googleAccount ?? KIM));
      if (!person?.invited) return error(HTTP_STATUS.FORBIDDEN, INVITE_ONLY);
      db.signedInId = person.id;
      const { id, name, canAddLessons } = person;
      return HttpResponse.json<SignedInPerson>({ id, name, canAddLessons });
    }),

    http.post(`${base}${API_PATHS.signOut}`, async () => {
      await delay();
      db.signedInId = undefined;
      return new HttpResponse(null, { status: HTTP_STATUS.NO_CONTENT });
    }),

    // Every other request comes from a signed-in person on the invite list: 401 when nobody is
    // signed in, 403 for anyone not invited. Answering nothing passes the request on.
    http.all(`${base}${API_PATHS.all}`, () => {
      if (db.signedInId === undefined) return error(HTTP_STATUS.UNAUTHORIZED, "Sign in first.");
      if (!signedIn(db)) return error(HTTP_STATUS.FORBIDDEN, INVITE_ONLY);
    }),

    http.get(`${base}${API_PATHS.me}`, async () => {
      await delay();
      const { id, name, canAddLessons } = me();
      return HttpResponse.json<SignedInPerson>({ id, name, canAddLessons });
    }),

    http.get(`${base}${API_PATHS.lessons}`, async ({ request }) => {
      await delay();
      const p = new URL(request.url).searchParams;
      const q = p.get("q")?.trim().toLowerCase();
      const level = p.get("level");
      const topic = p.get("topic")?.toLowerCase();
      const series = p.get("series")?.toLowerCase();
      const lessons = db.lessons.filter(
        (l) =>
          (!level || l.level === level) &&
          (!topic || l.topics.some((t) => t.name.toLowerCase() === topic)) &&
          (!series || l.series?.toLowerCase() === series) &&
          (!q || has(l.title, q)),
      );
      const sorted = [...lessons].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      return HttpResponse.json<LessonSummary[]>(sorted.map((l) => toSummary(db, l, me().id)));
    }),

    http.post(`${base}${API_PATHS.lessons}`, async ({ request }) => {
      if (!me().canAddLessons) return error(HTTP_STATUS.FORBIDDEN, "Only a lesson owner can add lessons.");
      await delay(notesDelayMs);
      // Cancel on the waiting screen: the notes are dropped and no lesson is made (S2-AC15).
      if (wasCancelled(request)) return error(HTTP_STATUS.CLIENT_CLOSED_REQUEST, "Cancelled");
      let body: CreateLessonRequest;
      if (request.headers.get("content-type")?.includes("multipart/form-data")) {
        // PROPOSED: field "data" holds the CreateLessonRequest JSON, field "file" the PDF.
        const form = await request.formData();
        const data = form.get("data");
        if (typeof data !== "string") return badRequest("Lesson data is missing");
        body = JSON.parse(data) as CreateLessonRequest;
        if (!form.get("file")) return badRequest("PDF file is missing");
      } else {
        body = (await request.json()) as CreateLessonRequest;
      }
      if (body.transcriptSource === "LINK") {
        if (!body.link?.trim()) return badRequest("Link is required");
        // A link with "unreadable" in it fails too, so the case can be seen in the browser.
        if (linkFails || body.link.includes("unreadable"))
          return error(HTTP_STATUS.UNPROCESSABLE_ENTITY, "Could not read this page");
      } else if (!body.title?.trim()) return badRequest("Title is required");
      if (body.topicNames.length > MAX_TOPICS) return badRequest(`At most ${MAX_TOPICS} topics`);
      const lesson = lessonFromRequest(db, body, me().id);
      db.lessons.push(lesson);
      const created = toLesson(db, lesson, me().id);
      void makeQuestions(db, lesson, options); // notes and quiz in one step; S3 checks until READY or FAILED
      return HttpResponse.json<Lesson>(created, { status: HTTP_STATUS.CREATED });
    }),

    http.get(`${base}${API_PATHS.lesson(":id")}`, async ({ params }) => {
      await delay();
      const lesson = findLesson(db, String(params.id));
      return lesson ? HttpResponse.json<Lesson>(toLesson(db, lesson, me().id)) : notFound("Lesson");
    }),

    http.patch(`${base}${API_PATHS.lesson(":id")}`, async ({ params, request }) => {
      await delay();
      const lesson = findLesson(db, String(params.id));
      if (!lesson) return notFound("Lesson");
      if (!owns(lesson)) return notOwner();
      const { topicNames, media, ...rest } = (await request.json()) as UpdateLessonRequest;
      if (topicNames && topicNames.length > MAX_TOPICS) return badRequest(`At most ${MAX_TOPICS} topics`);
      if (rest.title !== undefined && !rest.title.trim()) return badRequest("Title is required");
      if (rest.description && rest.description.length > MAX_DESCRIPTION)
        return badRequest(`Description is at most ${MAX_DESCRIPTION} characters`);
      Object.assign(lesson, rest, { updatedAt: now() });
      // An empty string clears an optional text field; media: null removes the media.
      for (const key of ["description", "series", "source", "summary"] as const)
        if (lesson[key] === "") delete lesson[key];
      if (media === null) delete lesson.media;
      else if (media) lesson.media = media;
      if (topicNames) lesson.topics = resolveTopics(db, topicNames, lesson.ownerId);
      return HttpResponse.json<Lesson>(toLesson(db, lesson, me().id));
    }),

    http.post(`${base}${API_PATHS.lessonVocab(":id")}`, async ({ params, request }) => {
      await delay();
      const lesson = findLesson(db, String(params.id));
      if (!lesson) return notFound("Lesson");
      if (!owns(lesson)) return notOwner();
      const input = (await request.json()) as VocabInput;
      const t = now();
      const entry: VocabEntry = {
        ...input,
        id: newId("voc"),
        fromSource: false,
        order: Math.max(0, ...lesson.vocab.map((v) => v.order)) + 1,
        createdAt: t,
        updatedAt: t,
      };
      lesson.vocab.push(entry);
      lesson.updatedAt = t;
      return HttpResponse.json<VocabEntry>(entry, { status: HTTP_STATUS.CREATED });
    }),

    http.patch(`${base}${API_PATHS.vocab(":id")}`, async ({ params, request }) => {
      await delay();
      const id = String(params.id);
      const lesson = findVocabOwner(db, id);
      const entry = lesson?.vocab.find((v) => v.id === id);
      if (!lesson || !entry) return notFound("Word");
      if (!owns(lesson)) return notOwner();
      const input = (await request.json()) as Partial<VocabInput>;
      const t = now();
      Object.assign(entry, input, { updatedAt: t });
      lesson.updatedAt = t;
      // Editing a word marks its questions stale.
      for (const q of db.questions) if (q.vocabId === id) q.stale = true;
      return HttpResponse.json<VocabEntry>(entry);
    }),

    http.delete(`${base}${API_PATHS.vocab(":id")}`, async ({ params }) => {
      await delay();
      const id = String(params.id);
      const lesson = findVocabOwner(db, id);
      if (!lesson) return notFound("Word");
      if (!owns(lesson)) return notOwner();
      lesson.vocab = lesson.vocab.filter((v) => v.id !== id);
      lesson.updatedAt = now();
      // Questions go, attempts stay for history (screens.md, "S3 - Lesson detail").
      db.questions = db.questions.filter((q) => q.vocabId !== id);
      return new HttpResponse(null, { status: HTTP_STATUS.NO_CONTENT });
    }),

    http.post(`${base}${API_PATHS.generateQuiz(":id")}`, async ({ params }) => {
      const lesson = findLesson(db, String(params.id));
      if (!lesson) return notFound("Lesson");
      if (!owns(lesson)) return notOwner();
      // "Create quiz" after FAILED, and "Done" or "Try again" after edits.
      if (lesson.status === "GENERATING_QUIZ")
        return error(HTTP_STATUS.CONFLICT, "The questions are already being made.");
      const ids = await makeQuestions(db, lesson, options);
      if (!ids) return error(HTTP_STATUS.SERVICE_UNAVAILABLE, "Could not make the questions.");
      return HttpResponse.json<GenerateQuizResponse>({ lesson: toLesson(db, lesson, me().id), generatedVocabIds: ids });
    }),

    http.post(`${base}${API_PATHS.quiz(":id")}`, async ({ params, request }) => {
      await delay();
      const lesson = findLesson(db, String(params.id));
      if (!lesson) return notFound("Lesson");
      const { mode } = (await request.json()) as StartQuizRequest;
      if (!isQuizMode(mode)) return badRequest("mode must be MULTIPLE_CHOICE, FILL_IN or MIXED");
      const questions = drawRun(db, lesson, mode, me().id);
      if (questions.length === 0) return badRequest("This lesson has no questions yet");
      const session: StoredSession = {
        id: newId("ses"),
        userId: me().id,
        lessonId: lesson.id,
        mode,
        questionCount: questions.length,
        questionIds: questions.map((q) => q.id),
        startedAt: now(),
      };
      db.sessions.push(session);
      return HttpResponse.json<QuizRun>({ sessionId: session.id, questions }, { status: HTTP_STATUS.CREATED });
    }),

    // "Continue" on S5: a lesson quiz run of the signed-in person, with each question's latest answer.
    // The questions are the run's as drawn, so the run can still be finished.
    http.get(`${base}${API_PATHS.quizSession(":id")}`, async ({ params }) => {
      await delay();
      const session = db.sessions.find((s) => s.id === String(params.id) && s.userId === me().id);
      if (!session?.lessonId) return notFound("Quiz session");
      const byId = new Map(db.questions.map((q) => [q.id, q]));
      const questions = session.questionIds.flatMap((id) => byId.get(id) ?? []);
      const latest = new Map<string, RunAnswer>();
      const answers = db.attempts.filter((x) => x.sessionId === session.id);
      // Times are compared as instants, since stored times may carry different offsets.
      answers.sort((x, y) => Date.parse(x.answeredAt) - Date.parse(y.answeredAt));
      for (const a of answers)
        latest.set(a.questionId, { questionId: a.questionId, userAnswer: a.userAnswer, correct: a.correct });
      // A word deleted or edited since the run started leaves a question that cannot be asked: the
      // run cannot go on (a question already answered may have gone stale; it is only shown).
      const cannotAsk =
        questions.length < session.questionIds.length || questions.some((q) => q.stale && !latest.has(q.id));
      if (cannotAsk) return error(HTTP_STATUS.CONFLICT, "Some words of this quiz run were changed since it started.");
      return HttpResponse.json<ResumedQuizRun>({
        sessionId: session.id,
        lessonId: session.lessonId,
        mode: session.mode,
        questions,
        answers: [...latest.values()],
      });
    }),

    // Days follow the learner's clock: the request names their time zone.
    http.get(`${base}${API_PATHS.dashboard}`, async ({ request }) => {
      await delay();
      const timeZone = new URL(request.url).searchParams.get("timeZone");
      if (!isTimeZone(timeZone)) return badRequest("timeZone must be an IANA time zone, e.g. Australia/Sydney");
      return HttpResponse.json<Dashboard>(dashboard(db, me().id, timeZone));
    }),

    http.get(`${base}${API_PATHS.reviewWordCounts}`, async () => {
      await delay();
      return HttpResponse.json<ReviewWordCounts>(reviewWordCounts(db, me().id));
    }),

    // A review run belongs to no lesson, so its answers change no lesson's last score or tag.
    http.post(`${base}${API_PATHS.review}`, async ({ request }) => {
      await delay();
      const { choice, mode, lessonIds } = (await request.json()) as StartReviewRequest;
      if (!isReviewChoice(choice)) return badRequest("Unknown review choice");
      if (!isQuizMode(mode)) return badRequest("mode must be MULTIPLE_CHOICE, FILL_IN or MIXED");
      if (lessonIds !== undefined && !(Array.isArray(lessonIds) && lessonIds.every((id) => typeof id === "string")))
        return badRequest("lessonIds must be a list of lesson ids");
      if (choice === "PICKED_LESSONS" && !lessonIds?.length) return badRequest("Pick at least one lesson");
      const { questions, vocab } = drawReview(db, me().id, choice, mode, lessonIds);
      if (questions.length === 0) return badRequest("There is nothing to review here yet");
      const session: StoredSession = {
        id: newId("ses"),
        userId: me().id,
        mode,
        questionCount: questions.length,
        startedAt: now(),
        questionIds: questions.map((q) => q.id),
      };
      db.sessions.push(session);
      return HttpResponse.json<ReviewRun>({ sessionId: session.id, questions, vocab }, { status: HTTP_STATUS.CREATED });
    }),

    http.post(`${base}${API_PATHS.attempts}`, async ({ request }) => {
      await delay();
      const body = (await request.json()) as CreateAttemptRequest;
      const question = db.questions.find((q) => q.id === body.questionId);
      if (!question) return notFound("Question");
      // A run belongs to the person who started it: answers go only into their own runs.
      const session = db.sessions.find((s) => s.id === body.sessionId && s.userId === me().id);
      if (!session) return notFound("Quiz session");
      const inRun = session.lessonId
        ? findLesson(db, session.lessonId)?.vocab.some((v) => v.id === question.vocabId)
        : session.questionIds?.includes(question.id);
      if (!inRun) return badRequest("This question is not in this run");
      // The word and question type are copied from the question, so the history follows the word.
      const attempt: Attempt = {
        ...body,
        vocabId: question.vocabId,
        questionType: question.type,
        id: newId("att"),
        userId: me().id,
        answeredAt: now(),
      };
      db.attempts.push(attempt);
      return HttpResponse.json<Attempt>(attempt, { status: HTTP_STATUS.CREATED });
    }),

    http.get(`${base}${API_PATHS.topics}`, async ({ request }) => {
      await delay();
      const q = new URL(request.url).searchParams.get("q")?.trim().toLowerCase() ?? "";
      return HttpResponse.json<Topic[]>(allTopics(db).filter((t) => has(t.name, q) || !q));
    }),

    http.get(`${base}${API_PATHS.series}`, async ({ request }) => {
      await delay();
      const q = new URL(request.url).searchParams.get("q")?.trim().toLowerCase() ?? "";
      const names = [...new Set(db.lessons.map((l) => l.series).filter((s): s is string => !!s))];
      return HttpResponse.json<string[]>(names.filter((s) => has(s, q) || !q));
    }),
  ];
}

// The browser starts signed out, so S7 shows first; "Sign in with Google" signs Kim in.
// Its dates are moved so the latest answer is today.
const browserDb = createDb();
browserDb.signedInId = undefined;
moveDatesToToday(browserDb);
export const handlers = createHandlers(browserDb, "", { notesDelayMs: 2000 });

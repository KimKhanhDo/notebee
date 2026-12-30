import { delay, http, HttpResponse } from "msw";
import { API_PATHS } from "../../constants/apiPaths";
import { HTTP_STATUS } from "../../constants/http";
import { isQuizMode } from "../../features/quiz/modes";
import { pickQuestions } from "../../features/quiz/picking/select";
import type {
  Attempt,
  CreateAttemptRequest,
  GenerateQuizResponse,
  Question,
  QuizMode,
  QuizRun,
  ResumedQuizRun,
  RunAnswer,
  StartQuizRequest,
} from "../../types";
import { findLesson, type MockDb, newId, now, type StoredLesson, toLesson } from "../db";
import { makeQuestions } from "../makeQuestions";
import { startRun } from "../startRun";
import { badMode, badRequest, error, notFound, notOwner } from "./answers";
import type { MockContext } from "./context";

function drawRun(db: MockDb, lesson: StoredLesson, mode: QuizMode, userId: string): Question[] {
  const vocabIds = new Set(lesson.vocab.map((v) => v.id));
  return pickQuestions({
    vocabIds: [...vocabIds],
    questions: db.questions.filter((q) => vocabIds.has(q.vocabId)),
    attempts: db.attempts.filter((a) => a.userId === userId && vocabIds.has(a.vocabId)),
    kind: mode,
  });
}

export function quizHandlers({ db, base, options, me, owns }: MockContext) {
  return [
    http.post(`${base}${API_PATHS.generateQuiz(":id")}`, async ({ params }) => {
      const lesson = findLesson(db, String(params.id));
      if (!lesson) return notFound("Lesson");
      if (!owns(lesson)) return notOwner();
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
      if (!isQuizMode(mode)) return badMode();
      const questions = drawRun(db, lesson, mode, me().id);
      if (questions.length === 0) return badRequest("This lesson has no questions yet");
      const session = startRun(db, { userId: me().id, lessonId: lesson.id, mode }, questions);
      return HttpResponse.json<QuizRun>({ sessionId: session.id, questions }, { status: HTTP_STATUS.CREATED });
    }),

    http.get(`${base}${API_PATHS.quizSession(":id")}`, async ({ params }) => {
      await delay();
      const session = db.sessions.find((s) => s.id === String(params.id) && s.userId === me().id);
      if (!session?.lessonId) return notFound("Quiz session");
      const byId = new Map(db.questions.map((q) => [q.id, q]));
      const questions = session.questionIds.flatMap((id) => byId.get(id) ?? []);
      const latest = new Map<string, RunAnswer>();
      const answers = db.attempts.filter((x) => x.sessionId === session.id);
      answers.sort((x, y) => Date.parse(x.answeredAt) - Date.parse(y.answeredAt));
      for (const a of answers)
        latest.set(a.questionId, { questionId: a.questionId, userAnswer: a.userAnswer, correct: a.correct });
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

    http.post(`${base}${API_PATHS.attempts}`, async ({ request }) => {
      await delay();
      const body = (await request.json()) as CreateAttemptRequest;
      const question = db.questions.find((q) => q.id === body.questionId);
      if (!question) return notFound("Question");
      const session = db.sessions.find((s) => s.id === body.sessionId && s.userId === me().id);
      if (!session) return notFound("Quiz session");
      const inRun = session.lessonId
        ? findLesson(db, session.lessonId)?.vocab.some((v) => v.id === question.vocabId)
        : session.questionIds?.includes(question.id);
      if (!inRun) return badRequest("This question is not in this run");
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
  ];
}

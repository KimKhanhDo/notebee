import { delay, http, HttpResponse } from "msw";
import { API_PATHS } from "../../constants/apiPaths";
import { HTTP_STATUS } from "../../constants/http";
import { MAX_ANSWER } from "../../constants/limits";
import { isQuizMode } from "../../features/quiz/modes";
import { pickQuestions } from "../../features/quiz/picking/pickQuestions";
import type {
  Attempt,
  CreateAttemptRequest,
  Question,
  QuizMode,
  QuizRun,
  ResumedQuizRun,
  RunAnswer,
  StartQuizRequest,
} from "../../types";
import { readable } from "../access";
import { findLesson, type MockDb, newId, now, type StoredLesson } from "../db";
import { startRun } from "../startRun";
import { badMode, badRequest, error, notFound, tooLongText } from "./answers";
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

export function quizHandlers({ db, base, me }: MockContext) {
  return [
    http.post(`${base}${API_PATHS.quiz(":id")}`, async ({ params, request }) => {
      await delay();
      const lesson = readable(findLesson(db, String(params.id)), me().id);
      if (lesson instanceof Response) return lesson;
      const { mode } = (await request.json()) as StartQuizRequest;
      if (!isQuizMode(mode)) return badMode();
      const questions = drawRun(db, lesson, mode, me().id);
      if (questions.length === 0) return error("NO_QUESTIONS", "This lesson has no questions yet");
      const session = startRun(db, { userId: me().id, lessonId: lesson.id, mode }, questions);
      return HttpResponse.json<QuizRun>({ sessionId: session.id, questions }, { status: HTTP_STATUS.CREATED });
    }),

    http.get(`${base}${API_PATHS.quizSession(":id")}`, async ({ params }) => {
      await delay();
      const session = db.sessions.find((s) => s.id === String(params.id) && s.userId === me().id);
      if (!session?.lessonId) return notFound("Quiz session");
      const lesson = readable(findLesson(db, session.lessonId), me().id);
      if (lesson instanceof Response) return lesson;
      const byId = new Map(db.questions.map((q) => [q.id, q]));
      const questions = session.questionIds.flatMap((id) => byId.get(id) ?? []);
      const latest = new Map<string, RunAnswer>();
      const answers = db.attempts.filter((x) => x.sessionId === session.id);
      answers.sort((x, y) => Date.parse(x.answeredAt) - Date.parse(y.answeredAt));
      for (const a of answers)
        latest.set(a.questionId, { questionId: a.questionId, userAnswer: a.userAnswer, correct: a.correct });
      const cannotAsk =
        questions.length < session.questionIds.length || questions.some((q) => q.stale && !latest.has(q.id));
      if (cannotAsk) return error("RUN_CHANGED", "Some words of this quiz run were changed since it started.");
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
      const texts = [body.sessionId, body.questionId, body.userAnswer];
      if (texts.some((text) => typeof text !== "string") || typeof body.correct !== "boolean")
        return badRequest("Required: sessionId, questionId, userAnswer, correct");
      const refused = tooLongText([["An answer", MAX_ANSWER, body.userAnswer]]);
      if (refused) return refused;
      const question = db.questions.find((q) => q.id === body.questionId);
      if (!question) return notFound("Question");
      const session = db.sessions.find((s) => s.id === body.sessionId && s.userId === me().id);
      if (!session) return notFound("Quiz session");
      if (!session.questionIds.includes(question.id)) return badRequest("This question is not in this run");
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

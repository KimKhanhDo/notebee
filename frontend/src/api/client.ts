import type {
  Attempt,
  CreateAttemptRequest,
  CreateLessonRequest,
  Dashboard,
  GenerateQuizResponse,
  Lesson,
  LessonSummary,
  Level,
  QuizMode,
  QuizRun,
  ResumedQuizRun,
  ReviewRun,
  ReviewWordCounts,
  SignedInPerson,
  StartQuizRequest,
  StartReviewRequest,
  Topic,
  UpdateLessonRequest,
  VocabEntry,
  VocabInput,
} from "../types";
import { API_PATHS } from "../constants/apiPaths";
import { toSearchParams } from "../lib/searchParams";
import { deviceTimeZone } from "./deviceTimeZone";
import { http } from "./http";

export interface LessonFilters {
  q?: string;
  level?: Level;
  topic?: string;
  series?: string;
}

export const api = {
  me: () => http.get<SignedInPerson>(API_PATHS.me),
  signIn: () => http.post<SignedInPerson>(API_PATHS.signIn),
  signOut: () => http.post<void>(API_PATHS.signOut),
  listLessons: (f: LessonFilters = {}) => http.get<LessonSummary[]>(API_PATHS.lessons, toSearchParams({ ...f })),
  // `signal` stops the request when the owner presses Cancel on the waiting screen (S2-AC15).
  createLesson: (body: CreateLessonRequest, pdf?: File, signal?: AbortSignal) => {
    if (!pdf) return http.post<Lesson>(API_PATHS.lessons, body, signal);
    const form = new FormData();
    form.set("data", JSON.stringify(body));
    form.set("file", pdf);
    return http.post<Lesson>(API_PATHS.lessons, form, signal);
  },
  getLesson: (id: string) => http.get<Lesson>(API_PATHS.lesson(id)),
  updateLesson: (id: string, body: UpdateLessonRequest) => http.patch<Lesson>(API_PATHS.lesson(id), body),
  addVocab: (lessonId: string, body: VocabInput) => http.post<VocabEntry>(API_PATHS.lessonVocab(lessonId), body),
  updateVocab: (id: string, body: Partial<VocabInput>) => http.patch<VocabEntry>(API_PATHS.vocab(id), body),
  deleteVocab: (id: string) => http.delete<void>(API_PATHS.vocab(id)),
  generateQuiz: (lessonId: string) => http.post<GenerateQuizResponse>(API_PATHS.generateQuiz(lessonId)),
  resumeQuiz: (sessionId: string) => http.get<ResumedQuizRun>(API_PATHS.quizSession(sessionId)),
  startQuiz: (lessonId: string, mode: QuizMode) =>
    http.post<QuizRun>(API_PATHS.quiz(lessonId), { mode } satisfies StartQuizRequest),
  // The learner's own time zone by default, so days follow their clock.
  dashboard: (timeZone = deviceTimeZone()) => http.get<Dashboard>(API_PATHS.dashboard, toSearchParams({ timeZone })),
  reviewWordCounts: () => http.get<ReviewWordCounts>(API_PATHS.reviewWordCounts),
  startReview: (body: StartReviewRequest) => http.post<ReviewRun>(API_PATHS.review, body),
  createAttempt: (body: CreateAttemptRequest) => http.post<Attempt>(API_PATHS.attempts, body),
  topics: (q = "") => http.get<Topic[]>(API_PATHS.topics, toSearchParams({ q })),
  series: (q = "") => http.get<string[]>(API_PATHS.series, toSearchParams({ q })),
};

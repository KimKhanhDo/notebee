// Typed client for the API in docs/api-contract.md. MSW answers in dev (P2-P3); the real backend from P4.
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
import { http } from "./http";

// Only the params that are set. Also used for the S1 page URL.
export function toSearchParams(params: Record<string, string | undefined>): URLSearchParams {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) p.set(k, v);
  return p;
}

export interface LessonFilters {
  q?: string;
  level?: Level;
  topic?: string;
  series?: string;
}

// The device's IANA time zone; UTC when the device does not say or names one the runtime does not know.
export function deviceTimeZone(): string {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  try {
    if (zone) {
      new Intl.DateTimeFormat("en", { timeZone: zone });
      return zone;
    }
  } catch {
    // an unknown zone such as "Etc/Unknown"
  }
  return "UTC";
}

export const api = {
  me: () => http.get<SignedInPerson>(API_PATHS.me),
  // Mock sign-in in P3: the mock picks the Google account. P4 sends Google's credential here.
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

import type {
  AiUsage,
  Attempt,
  CreateAttemptRequest,
  CreateLessonRequest,
  Dashboard,
  GenerateQuizResponse,
  Lesson,
  LessonList,
  Level,
  OpenedLesson,
  OpenShareLinkRequest,
  QuizMode,
  QuizRun,
  ResumedQuizRun,
  ReviewRun,
  ReviewWordCounts,
  SaveAiKeyRequest,
  SavedAiKey,
  ShareLink,
  SignedInPerson,
  SignInRequest,
  StartQuizRequest,
  StartReviewRequest,
  UpdateLessonRequest,
  VocabEntry,
  VocabInput,
  Whose,
} from "../types";
import { API_PATHS } from "../constants/apiPaths";
import { toSearchParams } from "../lib/searchParams";
import { deviceTimeZone } from "./deviceTimeZone";
import { http } from "./http";

export interface LessonFilters {
  q?: string;
  whose?: Whose;
  level?: Level;
  topic?: string;
  series?: string;
}

export interface PageRequest {
  page?: number;
  pageSize?: number;
}

const inZone = (timeZone = deviceTimeZone()) => toSearchParams({ timeZone });

export const api = {
  me: () => http.get<SignedInPerson>(API_PATHS.me),
  signIn: (code: string) => http.post<SignedInPerson>(API_PATHS.signIn, { code } satisfies SignInRequest),
  signOut: () => http.post<void>(API_PATHS.signOut),
  aiUsage: (timeZone?: string) => http.get<AiUsage>(API_PATHS.aiUsage, inZone(timeZone)),
  saveAiKey: (key: string) => http.put<SavedAiKey>(API_PATHS.aiKey, { key } satisfies SaveAiKeyRequest),
  removeAiKey: () => http.delete<void>(API_PATHS.aiKey),
  listLessons: (filters: LessonFilters = {}, { page, pageSize }: PageRequest = {}) =>
    http.get<LessonList>(
      API_PATHS.lessons,
      toSearchParams({ ...filters, page: page?.toString(), pageSize: pageSize?.toString() }),
    ),
  createLesson: (body: CreateLessonRequest, pdf?: File, signal?: AbortSignal, timeZone?: string) => {
    let data: CreateLessonRequest | FormData = body;
    if (pdf) {
      data = new FormData();
      data.set("data", JSON.stringify(body));
      data.set("file", pdf);
    }
    return http.post<Lesson>(API_PATHS.lessons, data, signal, inZone(timeZone));
  },
  getLesson: (id: string) => http.get<Lesson>(API_PATHS.lesson(id)),
  updateLesson: (id: string, body: UpdateLessonRequest) => http.patch<Lesson>(API_PATHS.lesson(id), body),
  deleteLesson: (id: string) => http.delete<void>(API_PATHS.lesson(id)),
  shareLesson: (id: string) => http.put<ShareLink>(API_PATHS.share(id)),
  stopSharing: (id: string) => http.delete<void>(API_PATHS.share(id)),
  openShareLink: (shareToken: string) =>
    http.post<OpenedLesson>(API_PATHS.sharedLessons, { shareToken } satisfies OpenShareLinkRequest),
  addVocab: (lessonId: string, body: VocabInput) => http.post<VocabEntry>(API_PATHS.lessonVocab(lessonId), body),
  updateVocab: (id: string, body: Partial<VocabInput>) => http.patch<VocabEntry>(API_PATHS.vocab(id), body),
  deleteVocab: (id: string) => http.delete<void>(API_PATHS.vocab(id)),
  generateQuiz: (lessonId: string) =>
    http.post<GenerateQuizResponse>(API_PATHS.generateQuiz(lessonId), undefined, undefined, inZone()),
  resumeQuiz: (sessionId: string) => http.get<ResumedQuizRun>(API_PATHS.quizSession(sessionId)),
  startQuiz: (lessonId: string, mode: QuizMode) =>
    http.post<QuizRun>(API_PATHS.quiz(lessonId), { mode } satisfies StartQuizRequest),
  dashboard: (timeZone?: string) => http.get<Dashboard>(API_PATHS.dashboard, inZone(timeZone)),
  reviewWordCounts: () => http.get<ReviewWordCounts>(API_PATHS.reviewWordCounts),
  startReview: (body: StartReviewRequest) => http.post<ReviewRun>(API_PATHS.review, body),
  createAttempt: (body: CreateAttemptRequest) => http.post<Attempt>(API_PATHS.attempts, body),
  topics: (whose?: Whose) => http.get<string[]>(API_PATHS.topics, toSearchParams({ whose })),
  series: (whose?: Whose) => http.get<string[]>(API_PATHS.series, toSearchParams({ whose })),
};

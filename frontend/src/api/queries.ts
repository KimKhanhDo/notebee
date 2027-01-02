import {
  MutationCache,
  QueryCache,
  QueryClient,
  queryOptions,
  useQuery,
  type QueryClientConfig,
} from "@tanstack/react-query";
import type { AiUsage, Lesson, QuizMode, SavedAiKey, SignedInPerson, StartReviewRequest, Whose } from "../types";
import { HTTP_STATUS } from "../constants/http";
import { api, type LessonFilters, type PageRequest } from "./client";
import { ApiError } from "./http";

// Never type a key by hand: a mistyped key gives no type error, only stale data on screen.
// "lessons", "topics" and "series" each begin every list of theirs, so invalidating one refreshes them all.
export const queryKeys = {
  me: ["me"] as const,
  lessons: ["lessons"] as const,
  lessonList: (filters: LessonFilters, pages: PageRequest = {}) => ["lessons", filters, pages] as const,
  lesson: (id: string) => ["lesson", id] as const,
  topics: ["topics"] as const,
  topicList: (whose?: Whose) => ["topics", whose] as const,
  series: ["series"] as const,
  seriesList: (whose?: Whose) => ["series", whose] as const,
  openedLink: (shareToken: string) => ["opened-link", shareToken] as const,
  quizRun: (lessonId: string, kind: QuizMode) => ["quiz-run", lessonId, kind] as const,
  resumedRun: (sessionId: string) => ["resumed-run", sessionId] as const,
  reviewWordCounts: ["review-word-counts"] as const,
  dashboard: ["dashboard"] as const,
  aiUsage: ["ai-usage"] as const,
  lessonDraft: ["lesson-draft"] as const,
  reviewRun: (request: StartReviewRequest) => ["review-run", request] as const,
};

export const lessonListQuery = (filters: LessonFilters, pages: PageRequest = {}) =>
  queryOptions({
    queryKey: queryKeys.lessonList(filters, pages),
    queryFn: () => api.listLessons(filters, pages),
  });

export const lessonQuery = (id: string) =>
  queryOptions({ queryKey: queryKeys.lesson(id), queryFn: () => api.getLesson(id) });

// A query although it is a POST: opening twice changes nothing, and it is sent once under StrictMode.
export const openedLinkQuery = (shareToken: string) =>
  queryOptions({ queryKey: queryKeys.openedLink(shareToken), queryFn: () => api.openShareLink(shareToken) });

export const quizRunQuery = (lessonId: string, kind: QuizMode) =>
  queryOptions({ queryKey: queryKeys.quizRun(lessonId, kind), queryFn: () => api.startQuiz(lessonId, kind) });

export const resumedRunQuery = (sessionId: string) =>
  queryOptions({ queryKey: queryKeys.resumedRun(sessionId), queryFn: () => api.resumeQuiz(sessionId) });

export const reviewRunQuery = (request: StartReviewRequest) =>
  queryOptions({ queryKey: queryKeys.reviewRun(request), queryFn: () => api.startReview(request) });

export const useReviewWordCounts = () =>
  useQuery({ queryKey: queryKeys.reviewWordCounts, queryFn: () => api.reviewWordCounts() });

export const useDashboard = () => useQuery({ queryKey: queryKeys.dashboard, queryFn: () => api.dashboard() });

export const useAiUsage = () => useQuery({ queryKey: queryKeys.aiUsage, queryFn: () => api.aiUsage() });

// Not by status: Google refusing a sign-in is a 401 too, and ends no session.
export const isSignedOut = (error: unknown) => error instanceof ApiError && error.code === "NOT_SIGNED_IN";

export const isNoLongerShared = (error: unknown) => error instanceof ApiError && error.code === "NO_LONGER_SHARED";

export const isKeyRefused = (error: unknown) => error instanceof ApiError && error.code === "AI_KEY_NOT_WORKING";

export const isOutOfTries = (error: unknown) => error instanceof ApiError && error.code === "NO_TRIES_LEFT";

// A request the server refused (400 to 499) would only be refused again.
function shouldRetry(failures: number, error: unknown): boolean {
  const refused =
    error instanceof ApiError &&
    error.status >= HTTP_STATUS.BAD_REQUEST &&
    error.status < HTTP_STATUS.INTERNAL_SERVER_ERROR;
  return !refused && failures < 3;
}

// The person changes only by signing in or out. `retryOnMount: false` lets S7 show a failure
// the app already waited for, without fetching again.
export const useMe = ({ retryOnMount = true }: { retryOnMount?: boolean } = {}) =>
  useQuery({ queryKey: queryKeys.me, queryFn: () => api.me(), staleTime: Infinity, retryOnMount });

export function createQueryClient(onSessionEnded: () => void, config: QueryClientConfig = {}): QueryClient {
  const onError = (error: unknown) => {
    if (isSignedOut(error)) onSessionEnded();
  };
  const client = new QueryClient({
    ...config,
    queryCache: new QueryCache({ onError }),
    mutationCache: new MutationCache({ onError }),
    defaultOptions: {
      ...config.defaultOptions,
      queries: { retry: shouldRetry, ...config.defaultOptions?.queries },
    },
  });
  // Typed by the learner, not loaded: it stays while nothing reads it, however long they are on S8.
  client.setQueryDefaults(queryKeys.lessonDraft, { gcTime: Infinity });
  return client;
}
export const useTopics = (whose?: Whose) =>
  useQuery({ queryKey: queryKeys.topicList(whose), queryFn: () => api.topics(whose) });
export const useSeries = (whose?: Whose) =>
  useQuery({ queryKey: queryKeys.seriesList(whose), queryFn: () => api.series(whose) });

// Written into the cache, not reloaded: a reload that fails would leave the old key on screen.
function setAiKey(qc: QueryClient, aiKey: SavedAiKey | undefined) {
  qc.setQueryData<AiUsage>(queryKeys.aiUsage, (usage) => usage && { ...usage, aiKey });
}

// S1's cards show status, word count, score and topics, so most changes refresh the lists too.
export const refresh = {
  // Lesson queries are not keyed by person: none of the last person's may show.
  signedIn(qc: QueryClient, person: SignedInPerson) {
    qc.clear();
    qc.setQueryData(queryKeys.me, person);
  },
  signedOut(qc: QueryClient) {
    qc.clear();
  },
  lessonSaved(qc: QueryClient, lesson: Lesson) {
    qc.setQueryData(queryKeys.lesson(lesson.id), lesson);
    return qc.invalidateQueries({ queryKey: queryKeys.lessons });
  },
  lessonInfoSaved(qc: QueryClient, lesson: Lesson) {
    return Promise.all([
      refresh.lessonSaved(qc, lesson),
      qc.invalidateQueries({ queryKey: queryKeys.topics }),
      qc.invalidateQueries({ queryKey: queryKeys.series }),
    ]);
  },
  // No copy of the lesson came back: a word was added, edited or deleted, or a call failed.
  lessonChanged(qc: QueryClient, lessonId: string) {
    return Promise.all([
      qc.invalidateQueries({ queryKey: queryKeys.lesson(lessonId) }),
      qc.invalidateQueries({ queryKey: queryKeys.lessons }),
    ]);
  },
  async sharingChanged(qc: QueryClient, lessonId: string, shareToken: string | undefined) {
    const queryKey = queryKeys.lesson(lessonId);
    // S3 asks again while a quiz is being made: an answer already on its way would undo the change.
    await qc.cancelQueries({ queryKey });
    qc.setQueryData<Lesson>(queryKey, (lesson) => lesson && { ...lesson, shareToken });
    await qc.invalidateQueries({ queryKey: queryKeys.lessons });
  },
  // Removed, not only marked as old: no page may show the deleted lesson while it loads or fails to.
  // The lists go before S3 is left, so that the next page starts without them. The lesson goes after:
  // S3, still on screen, would ask for it again.
  async lessonDeleted(qc: QueryClient, lessonId: string, leavePage: () => void | Promise<void>) {
    for (const queryKey of [queryKeys.lessons, queryKeys.dashboard, queryKeys.reviewWordCounts]) {
      qc.removeQueries({ queryKey });
    }
    await leavePage();
    qc.removeQueries({ queryKey: queryKeys.lesson(lessonId) });
    await Promise.all([
      qc.invalidateQueries({ queryKey: queryKeys.topics }),
      qc.invalidateQueries({ queryKey: queryKeys.series }),
    ]);
  },
  // The usage too: a quiz that has just failed may be the first sign that the own key stopped working.
  lessonStatusChanged(qc: QueryClient) {
    return Promise.all([qc.invalidateQueries({ queryKey: queryKeys.lessons }), refresh.aiUsed(qc)]);
  },
  // "all": a call can end after its page was left, and the next page must not start from the old numbers.
  aiUsed(qc: QueryClient) {
    return qc.invalidateQueries({ queryKey: queryKeys.aiUsage, refetchType: "all" });
  },
  aiKeySaved(qc: QueryClient, savedKey: SavedAiKey) {
    setAiKey(qc, savedKey);
  },
  aiKeyRemoved(qc: QueryClient) {
    setAiKey(qc, undefined);
  },
  answerSaved(qc: QueryClient) {
    return Promise.all([
      qc.invalidateQueries({ queryKey: queryKeys.lessons }),
      qc.invalidateQueries({ queryKey: queryKeys.reviewWordCounts }),
      qc.invalidateQueries({ queryKey: queryKeys.dashboard }),
    ]);
  },
};

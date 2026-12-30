// Every TanStack Query key and query, and what each change must refresh. Screens use these and
// never type a key by hand: a mistyped key gives no type error, only stale data on screen.
import {
  MutationCache,
  QueryCache,
  QueryClient,
  queryOptions,
  useQuery,
  type QueryClientConfig,
} from "@tanstack/react-query";
import type { Lesson, QuizMode, SignedInPerson, StartReviewRequest } from "../types";
import { HTTP_STATUS } from "../constants/http";
import { api, type LessonFilters } from "./client";
import { ApiError } from "./http";

// ["lessons"] is the prefix of every lesson list, so invalidating it refreshes S1 for any filters.
export const queryKeys = {
  me: ["me"] as const,
  lessons: ["lessons"] as const,
  lessonList: (filters: LessonFilters) => ["lessons", filters] as const,
  lesson: (id: string) => ["lesson", id] as const,
  topics: ["topics"] as const,
  series: ["series"] as const,
  quizRun: (lessonId: string, kind: QuizMode) => ["quiz-run", lessonId, kind] as const,
  resumedRun: (sessionId: string) => ["resumed-run", sessionId] as const,
  reviewWordCounts: ["review-word-counts"] as const,
  dashboard: ["dashboard"] as const,
  reviewRun: (request: StartReviewRequest) => ["review-run", request] as const,
};

// Spread into useQuery to add screen-specific options, e.g. useQuery({ ...lessonQuery(id), refetchInterval }).
export const lessonListQuery = (filters: LessonFilters) =>
  queryOptions({ queryKey: queryKeys.lessonList(filters), queryFn: () => api.listLessons(filters) });

export const lessonQuery = (id: string) =>
  queryOptions({ queryKey: queryKeys.lesson(id), queryFn: () => api.getLesson(id) });

export const quizRunQuery = (lessonId: string, kind: QuizMode) =>
  queryOptions({ queryKey: queryKeys.quizRun(lessonId, kind), queryFn: () => api.startQuiz(lessonId, kind) });

// S5 "Continue": the unfinished run, with the answers given so far.
export const resumedRunQuery = (sessionId: string) =>
  queryOptions({ queryKey: queryKeys.resumedRun(sessionId), queryFn: () => api.resumeQuiz(sessionId) });

export const reviewRunQuery = (request: StartReviewRequest) =>
  queryOptions({ queryKey: queryKeys.reviewRun(request), queryFn: () => api.startReview(request) });

export const useReviewWordCounts = () =>
  useQuery({ queryKey: queryKeys.reviewWordCounts, queryFn: () => api.reviewWordCounts() });

// S5: the learner's own numbers, by the time zone of this device.
export const useDashboard = () => useQuery({ queryKey: queryKeys.dashboard, queryFn: () => api.dashboard() });

// Nobody is signed in, or the account is not invited: S7 is the only way on.
export const isSignedOut = (error: unknown) =>
  error instanceof ApiError && (error.status === HTTP_STATUS.UNAUTHORIZED || error.status === HTTP_STATUS.FORBIDDEN);

// The signed-in person, fetched once: it changes only by signing in or out (`refresh.signedIn`, `refresh.signedOut`).
// `retryOnMount: false` keeps a failure the app already waited for (S7 after the other screens) instead of fetching again.
export const useMe = ({ retryOnMount = true }: { retryOnMount?: boolean } = {}) =>
  useQuery({ queryKey: queryKeys.me, queryFn: () => api.me(), staleTime: Infinity, retryOnMount });

// The app's query client. A 401 on any request means the session ended: `onSessionEnded` takes
// the person to S7. Refusals from sign-in are never retried.
export function createQueryClient(onSessionEnded: () => void, config: QueryClientConfig = {}): QueryClient {
  const onError = (error: unknown) => {
    if (error instanceof ApiError && error.status === HTTP_STATUS.UNAUTHORIZED) onSessionEnded();
  };
  return new QueryClient({
    ...config,
    queryCache: new QueryCache({ onError }),
    mutationCache: new MutationCache({ onError }),
    defaultOptions: {
      ...config.defaultOptions,
      queries: { retry: (failures, error) => !isSignedOut(error) && failures < 3, ...config.defaultOptions?.queries },
    },
  });
}
export const useTopics = () => useQuery({ queryKey: queryKeys.topics, queryFn: () => api.topics() });
export const useSeries = () => useQuery({ queryKey: queryKeys.series, queryFn: () => api.series() });

// What each change refreshes. S1 cards show status, word count, last score and topics, so most
// changes to a lesson also refresh the lesson lists.
export const refresh = {
  // A new person: nothing cached for the last one may show (lesson queries are not keyed by person).
  signedIn(qc: QueryClient, person: SignedInPerson) {
    qc.clear();
    qc.setQueryData(queryKeys.me, person);
  },
  signedOut(qc: QueryClient) {
    qc.clear();
  },
  // The server sent back the updated lesson (save info, generate quiz).
  lessonSaved(qc: QueryClient, lesson: Lesson) {
    qc.setQueryData(queryKeys.lesson(lesson.id), lesson);
    return qc.invalidateQueries({ queryKey: queryKeys.lessons });
  },
  // A new lesson (S2) can also bring a new topic or series name.
  lessonCreated(qc: QueryClient, lesson: Lesson) {
    return refresh.lessonInfoSaved(qc, lesson);
  },
  // Lesson info can add a topic or a series name, so the pickers and filters reload too.
  lessonInfoSaved(qc: QueryClient, lesson: Lesson) {
    return Promise.all([
      refresh.lessonSaved(qc, lesson),
      qc.invalidateQueries({ queryKey: queryKeys.topics }),
      qc.invalidateQueries({ queryKey: queryKeys.series }),
    ]);
  },
  // The lesson changed on the server but no copy came back (word added, edited or deleted; a failed call).
  lessonChanged(qc: QueryClient, lessonId: string) {
    return Promise.all([
      qc.invalidateQueries({ queryKey: queryKeys.lesson(lessonId) }),
      qc.invalidateQueries({ queryKey: queryKeys.lessons }),
    ]);
  },
  // A lesson's status changed while S3 was checking it (its quiz is READY or FAILED): S1's label.
  lessonStatusChanged(qc: QueryClient) {
    return qc.invalidateQueries({ queryKey: queryKeys.lessons });
  },
  // An answer was stored: S1's In progress / Completed tag and last score, S6's word counts and S5's numbers.
  answerSaved(qc: QueryClient) {
    return Promise.all([
      qc.invalidateQueries({ queryKey: queryKeys.lessons }),
      qc.invalidateQueries({ queryKey: queryKeys.reviewWordCounts }),
      qc.invalidateQueries({ queryKey: queryKeys.dashboard }),
    ]);
  },
};

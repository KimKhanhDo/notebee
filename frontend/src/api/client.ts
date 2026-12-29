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

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

// Nobody is signed in (401), or the account is not on the invite list (403).
export const NOT_SIGNED_IN_STATUS = 401;
export const NOT_INVITED_STATUS = 403;

// POST /api/lessons with a link: the page could not be read, so no lesson was created.
export const UNREADABLE_PAGE_STATUS = 422;

// Base URL is empty in the browser (same origin); tests pass an absolute one.
let baseUrl = "";
export function setApiBaseUrl(url: string) {
  baseUrl = url;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(baseUrl + path, init);
  if (!res.ok) {
    const body: unknown = await res.json().catch(() => undefined); // not every error page is JSON
    throw new ApiError(res.status, messageIn(body) ?? res.statusText);
  }
  // The answers follow the contract (docs/openapi.yaml); they are not checked one by one here.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  return (res.status === 204 ? undefined : await res.json()) as T;
}

function messageIn(body: unknown): string | undefined {
  if (typeof body !== "object" || body === null || !("message" in body)) return undefined;
  return typeof body.message === "string" ? body.message : undefined;
}

// A FormData body needs no header of ours: the browser writes it, with the boundary.
const json = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

// Only the params that are set. Also used for the S1 page URL.
export function toSearchParams(params: Record<string, string | undefined>): URLSearchParams {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) p.set(k, v);
  return p;
}

function query(params: Record<string, string | undefined>): string {
  const s = toSearchParams(params).toString();
  return s ? `?${s}` : "";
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
  me: () => request<SignedInPerson>("/api/me"),
  // Mock sign-in in P3: the mock picks the Google account. P4 sends Google's credential here.
  signIn: () => request<SignedInPerson>("/api/auth/sign-in", { method: "POST" }),
  signOut: () => request<void>("/api/auth/sign-out", { method: "POST" }),
  listLessons: (f: LessonFilters = {}) => request<LessonSummary[]>(`/api/lessons${query({ ...f })}`),
  // `signal` stops the request when the owner presses Cancel on the waiting screen (S2-AC15).
  createLesson: (body: CreateLessonRequest, pdf?: File, signal?: AbortSignal) => {
    if (!pdf) return request<Lesson>("/api/lessons", { ...json("POST", body), signal });
    const form = new FormData();
    form.set("data", JSON.stringify(body));
    form.set("file", pdf);
    return request<Lesson>("/api/lessons", { method: "POST", body: form, signal });
  },
  getLesson: (id: string) => request<Lesson>(`/api/lessons/${id}`),
  updateLesson: (id: string, body: UpdateLessonRequest) => request<Lesson>(`/api/lessons/${id}`, json("PATCH", body)),
  addVocab: (lessonId: string, body: VocabInput) =>
    request<VocabEntry>(`/api/lessons/${lessonId}/vocab`, json("POST", body)),
  updateVocab: (id: string, body: Partial<VocabInput>) => request<VocabEntry>(`/api/vocab/${id}`, json("PATCH", body)),
  deleteVocab: (id: string) => request<void>(`/api/vocab/${id}`, { method: "DELETE" }),
  generateQuiz: (lessonId: string) =>
    request<GenerateQuizResponse>(`/api/lessons/${lessonId}/quiz/generate`, { method: "POST" }),
  resumeQuiz: (sessionId: string) => request<ResumedQuizRun>(`/api/quiz-sessions/${sessionId}`),
  startQuiz: (lessonId: string, mode: QuizMode) =>
    request<QuizRun>(`/api/lessons/${lessonId}/quiz`, json("POST", { mode } satisfies StartQuizRequest)),
  // The learner's own time zone by default, so days follow their clock.
  dashboard: (timeZone = deviceTimeZone()) => request<Dashboard>(`/api/dashboard${query({ timeZone })}`),
  reviewWordCounts: () => request<ReviewWordCounts>("/api/review/word-counts"),
  startReview: (body: StartReviewRequest) => request<ReviewRun>("/api/review", json("POST", body)),
  createAttempt: (body: CreateAttemptRequest) => request<Attempt>("/api/attempts", json("POST", body)),
  topics: (q = "") => request<Topic[]>(`/api/topics${query({ q })}`),
  series: (q = "") => request<string[]>(`/api/series${query({ q })}`),
};

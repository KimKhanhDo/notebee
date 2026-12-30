// The paths of the API (docs/openapi.yaml), shared by the client and the mock. The mock gives ":id"
// where the client gives an id.
export const API_PATHS = {
  all: "/api/*", // every request, for the mock's sign-in check
  me: "/api/me",
  signIn: "/api/auth/sign-in",
  signOut: "/api/auth/sign-out",
  lessons: "/api/lessons",
  lesson: (id: string) => `/api/lessons/${id}`,
  lessonVocab: (lessonId: string) => `/api/lessons/${lessonId}/vocab`,
  vocab: (id: string) => `/api/vocab/${id}`,
  generateQuiz: (lessonId: string) => `/api/lessons/${lessonId}/quiz/generate`,
  quiz: (lessonId: string) => `/api/lessons/${lessonId}/quiz`,
  quizSession: (sessionId: string) => `/api/quiz-sessions/${sessionId}`,
  dashboard: "/api/dashboard",
  reviewWordCounts: "/api/review/word-counts",
  review: "/api/review",
  attempts: "/api/attempts",
  topics: "/api/topics",
  series: "/api/series",
} as const;

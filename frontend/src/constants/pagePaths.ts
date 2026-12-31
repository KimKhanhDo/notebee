export const PAGE_PATHS = {
  signIn: "/sign-in",
  dashboard: "/",
  lessons: "/lessons",
  addLesson: "/lessons/new",
  lesson: (id: string) => `/lessons/${id}`,
  quiz: (lessonId: string) => `/lessons/${lessonId}/quiz`,
  sharedLesson: (shareToken: string) => `/shared/${shareToken}`,
  review: "/review",
  settings: "/settings",
} as const;

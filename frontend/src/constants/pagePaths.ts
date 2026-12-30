// The addresses of the app's pages (docs/screens.md, "Screens"). The routes give ":id" where a link
// gives an id.
export const PAGE_PATHS = {
  signIn: "/sign-in", // S7
  dashboard: "/", // S5
  lessons: "/lessons", // S1
  addLesson: "/lessons/new", // S2
  lesson: (id: string) => `/lessons/${id}`, // S3
  quiz: (lessonId: string) => `/lessons/${lessonId}/quiz`, // S4
  review: "/review", // S6
} as const;

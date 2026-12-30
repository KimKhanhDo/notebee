import type { RouteObject } from "react-router";
import { PageError } from "./components/PageError";
import { PAGE_PATHS } from "./constants/pagePaths";
import { DashboardPage } from "./features/dashboard/DashboardPage";
import { AddLessonPage } from "./features/lesson-form/AddLessonPage";
import { LessonDetailPage } from "./features/lesson-detail/LessonDetailPage";
import { LessonsPage } from "./features/lessons/LessonsPage";
import { QuizPage } from "./features/quiz/QuizPage";
import { ReviewPage } from "./features/quiz/ReviewPage";
import { SignInPage } from "./features/sign-in/SignInPage";
import { Layout } from "./Layout";

// Screens S1-S7 (docs/screens.md, "Screens").
export const routes: RouteObject[] = [
  { path: PAGE_PATHS.signIn, element: <SignInPage />, errorElement: <PageError alone /> }, // S7
  {
    element: <Layout />,
    errorElement: <PageError alone />, // the layout itself broke
    children: [
      {
        errorElement: <PageError />, // a page broke: the card takes its place, the sidebar stays
        children: [
          { path: PAGE_PATHS.dashboard, element: <DashboardPage /> }, // S5
          { path: PAGE_PATHS.lessons, element: <LessonsPage /> }, // S1
          { path: PAGE_PATHS.addLesson, element: <AddLessonPage /> }, // S2
          { path: PAGE_PATHS.lesson(":id"), element: <LessonDetailPage /> }, // S3
          { path: PAGE_PATHS.quiz(":id"), element: <QuizPage /> }, // S4
          { path: PAGE_PATHS.review, element: <ReviewPage /> }, // S6
        ],
      },
    ],
  },
];

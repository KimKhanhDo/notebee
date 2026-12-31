import type { RouteObject } from "react-router";
import { PageError } from "./components/PageError";
import { PAGE_PATHS } from "./constants/pagePaths";
import { DashboardPage } from "./features/dashboard/DashboardPage";
import { AddLessonPage } from "./features/lesson-form/AddLessonPage";
import { LessonDetailPage } from "./features/lesson-detail/LessonDetailPage";
import { LessonsPage } from "./features/lessons/LessonsPage";
import { QuizPage } from "./features/quiz/QuizPage";
import { ReviewPage } from "./features/quiz/review/ReviewPage";
import { SettingsPage } from "./features/settings/SettingsPage";
import { SharedLessonPage } from "./features/shared-lesson/SharedLessonPage";
import { SignInPage } from "./features/sign-in/SignInPage";
import { Layout } from "./Layout";

export const routes: RouteObject[] = [
  { path: PAGE_PATHS.signIn, element: <SignInPage />, errorElement: <PageError alone /> },
  {
    element: <Layout />,
    errorElement: <PageError alone />,
    children: [
      {
        errorElement: <PageError />, // a page broke: the sidebar stays
        children: [
          { path: PAGE_PATHS.dashboard, element: <DashboardPage /> },
          { path: PAGE_PATHS.lessons, element: <LessonsPage /> },
          { path: PAGE_PATHS.addLesson, element: <AddLessonPage /> },
          { path: PAGE_PATHS.lesson(":id"), element: <LessonDetailPage /> },
          { path: PAGE_PATHS.quiz(":id"), element: <QuizPage /> },
          { path: PAGE_PATHS.sharedLesson(":token"), element: <SharedLessonPage /> },
          { path: PAGE_PATHS.review, element: <ReviewPage /> },
          { path: PAGE_PATHS.settings, element: <SettingsPage /> },
        ],
      },
    ],
  },
];

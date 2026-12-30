// The app's routes, and the layout around every screen but S7: the sidebar (screens.md, "Sidebar") and the page.
import type { QueryClient } from "@tanstack/react-query";
import { Navigate, Outlet, ScrollRestoration, useLocation, type DataRouter, type RouteObject } from "react-router";
import { Sidebar } from "./components/Sidebar";
import { refresh, useMe } from "./api/queries";
import { PAGE_PATHS } from "./constants/pagePaths";
import { DashboardPage } from "./features/dashboard/DashboardPage";
import { AddLessonPage } from "./features/lesson-form/AddLessonPage";
import { LessonDetailPage } from "./features/lesson-detail/LessonDetailPage";
import { LessonsPage } from "./features/lessons/LessonsPage";
import { QuizPage } from "./features/quiz/QuizPage";
import { ReviewPage } from "./features/quiz/ReviewPage";
import { signInUrl } from "./features/sign-in/next";
import { SignInPage } from "./features/sign-in/SignInPage";
import { Loading } from "./components/Loading";
import { PageError } from "./components/PageError";

// The session ended while the app was open (a 401 on any request): forget the person's data and
// go to S7, which remembers the page. Nothing to do on S7 itself, which expects the 401.
export function sessionEnded(router: Pick<DataRouter, "state" | "navigate">, qc: QueryClient) {
  const { location } = router.state;
  if (location.pathname === PAGE_PATHS.signIn) return;
  refresh.signedOut(qc);
  void router.navigate(signInUrl(location), { replace: true });
}

// The page beside the sidebar; on a phone, with room for the bottom bar. A screen that needs more width
// marks its page with "data-wide", a little more with "data-medium-wide", and S3 with "data-lesson-wide"; one
// not moved to Tailwind yet sets it in its own CSS ("body:has(...) main").
// A screen whose head stays at the very top while the page scrolls marks its page with "data-flush-top".
const MAIN =
  "mx-auto w-full max-w-[44rem] has-data-lesson-wide:max-w-[60rem] has-data-medium-wide:max-w-[64rem] has-data-wide:max-w-[76rem] min-w-0 flex-1 px-4 pt-6 has-data-flush-top:pt-0 pb-[calc(96px+env(safe-area-inset-bottom))] md:px-8 md:pt-8 md:pb-12";

// Every screen but S7 needs a signed-in person: anyone else goes to S7, which remembers the page.
// When the app cannot be reached, S7 says so and offers "Try again" (S7-AC4).
function Layout() {
  const me = useMe();
  const location = useLocation();
  if (me.isPending)
    return (
      <main className={MAIN}>
        <Loading />
      </main>
    );
  if (me.isError) return <Navigate to={signInUrl(location)} replace />;
  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      {/* Moves the focus without changing the URL: a "#main" history entry would make
          ScrollRestoration restore an old scroll position instead. */}
      <a
        // Out of sight until the keyboard reaches it, first on every page.
        className="absolute top-2 left-2 z-100 -translate-y-[200%] rounded-pill bg-blue px-4 py-2 font-bold text-on-blue no-underline focus-visible:translate-y-0"
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("main")?.focus();
        }}
      >
        Skip to content
      </a>
      <Sidebar name={me.data.name} canAddLessons={me.data.canAddLessons} />
      <main id="main" className={MAIN} tabIndex={-1}>
        <Outlet />
      </main>
      {/* A new page opens at its top; Back returns to where the page was. */}
      <ScrollRestoration />
    </div>
  );
}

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

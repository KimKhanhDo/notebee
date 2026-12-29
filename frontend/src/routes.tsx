// The app's routes, and the layout around every screen but S7: the sidebar (screens.md, "Sidebar") and the page.
import { useMutation, useQueryClient, type QueryClient } from "@tanstack/react-query";
import {
  Link,
  Navigate,
  NavLink,
  Outlet,
  ScrollRestoration,
  useLocation,
  useNavigate,
  type DataRouter,
  type RouteObject,
} from "react-router";
import { useEffect, useId, useRef, useState } from "react";
import { api } from "./api/client";
import { Icon } from "./components/Icon";
import { ThemeSwitch } from "./components/ThemeChoice";
import { refresh, useMe } from "./api/queries";
import { DashboardPage } from "./features/dashboard/DashboardPage";
import { AddLessonPage } from "./features/lesson-form/AddLessonPage";
import { LessonDetailPage } from "./features/lesson-detail/LessonDetailPage";
import { LessonsPage } from "./features/lessons/LessonsPage";
import { QuizPage } from "./features/quiz/QuizPage";
import { ReviewPage } from "./features/quiz/ReviewPage";
import { signInUrl, SIGN_IN_PATH } from "./features/sign-in/next";
import { SignInPage } from "./features/sign-in/SignInPage";
import { Loading } from "./components/Loading";
import { PageError } from "./components/PageError";

function Sidebar({ name, canAddLessons }: { name: string; canAddLessons: boolean }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const signOut = useMutation({
    mutationFn: () => api.signOut(),
    onSuccess: () => {
      // Forget the person's data, then go to S7 in the same tick, before any screen renders again:
      // S7 then asks the server afresh who is signed in.
      refresh.signedOut(qc);
      void navigate(SIGN_IN_PATH, { replace: true });
    },
  });
  // "Lessons" is the current part on the list, a lesson and its quiz; "Add lesson" has its own item.
  const { pathname } = useLocation();
  const inLessons = pathname.startsWith("/lessons") && pathname !== "/lessons/new";

  // On a phone, Sign out sits in the bottom bar beside the other items, so it asks first
  // (screens.md, "Sidebar"). On a wide screen it signs out straight away.
  // The card belongs to the page it was opened on, so tapping another item meanwhile closes it.
  const [askedOn, setAskedOn] = useState<string>();
  const asking = askedOn === pathname;
  const signOutButton = useRef<HTMLButtonElement>(null);
  const cancelButton = useRef<HTMLButtonElement>(null);
  const askId = useId();
  const pressSignOut = () => {
    if (window.matchMedia?.("(max-width: 47.99rem)").matches) setAskedOn(pathname);
    else signOut.mutate();
  };
  const stopAsking = () => {
    setAskedOn(undefined);
    signOutButton.current?.focus();
  };
  // The card opens on the safe choice, and Escape closes it.
  useEffect(() => {
    if (!asking) return;
    cancelButton.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setAskedOn(undefined);
      signOutButton.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [asking]);

  return (
    <>
      <nav className="sidebar" aria-label="Main">
        <p className="sidebar__brand">
          <Icon name="notebook" />
          <span>
            Note<span className="brand-bee">bee</span>
          </span>
        </p>
        <p className="sidebar__me">
          <span className="sidebar__avatar" aria-hidden="true">
            {Array.from(name.trim())[0]?.toUpperCase()}
          </span>
          <b>{name}</b>
        </p>
        <ul>
          <li>
            <NavLink to="/" end className="sidebar__item">
              <Icon name="home" />
              Dashboard
            </NavLink>
          </li>
          <li>
            <Link
              to="/lessons"
              className={inLessons ? "sidebar__item active" : "sidebar__item"}
              aria-current={inLessons ? "page" : undefined}
            >
              <Icon name="lessons" />
              Lessons
            </Link>
          </li>
          <li>
            <NavLink to="/review" className="sidebar__item">
              <Icon name="review" />
              Review
            </NavLink>
          </li>
          {canAddLessons && (
            <li>
              <NavLink to="/lessons/new" className="sidebar__item">
                <Icon name="add" />
                Add lesson
              </NavLink>
            </li>
          )}
          <li className="sidebar__theme">
            <ThemeSwitch />
          </li>
          <li>
            <button
              type="button"
              className={asking ? "sidebar__item pressed" : "sidebar__item"}
              onClick={pressSignOut}
              disabled={signOut.isPending}
              ref={signOutButton}
            >
              <Icon name="signOut" />
              Sign out
            </button>
          </li>
        </ul>
        {signOut.isError && (
          <p role="alert" className="sidebar__error">
            Could not sign out: {signOut.error.message}
          </p>
        )}
      </nav>
      {asking && (
        <>
          <div className="bar-scrim" aria-hidden="true" onClick={stopAsking} />
          <div
            className="bar-card"
            role="alertdialog"
            aria-labelledby={`${askId}-title`}
            aria-describedby={`${askId}-text`}
          >
            <h2 id={`${askId}-title`}>Sign out?</h2>
            <p id={`${askId}-text`}>You can sign in again with Google at any time.</p>
            <div className="bar-card__buttons">
              <button type="button" className="button button--quiet" onClick={stopAsking} ref={cancelButton}>
                Cancel
              </button>
              <button type="button" className="button" onClick={() => signOut.mutate()} disabled={signOut.isPending}>
                Sign out
              </button>
            </div>
          </div>
        </>
      )}
    </>
  );
}

// The session ended while the app was open (a 401 on any request): forget the person's data and
// go to S7, which remembers the page. Nothing to do on S7 itself, which expects the 401.
export function sessionEnded(router: Pick<DataRouter, "state" | "navigate">, qc: QueryClient) {
  const { location } = router.state;
  if (location.pathname === SIGN_IN_PATH) return;
  refresh.signedOut(qc);
  void router.navigate(signInUrl(location), { replace: true });
}

// Every screen but S7 needs a signed-in person: anyone else goes to S7, which remembers the page.
// When the app cannot be reached, S7 says so and offers "Try again" (S7-AC4).
function Layout() {
  const me = useMe();
  const location = useLocation();
  if (me.isPending)
    return (
      <main>
        <Loading />
      </main>
    );
  if (me.isError) return <Navigate to={signInUrl(location)} replace />;
  return (
    <div className="app">
      {/* Moves the focus without changing the URL: a "#main" history entry would make
          ScrollRestoration restore an old scroll position instead. */}
      <a
        className="skip-link"
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("main")?.focus();
        }}
      >
        Skip to content
      </a>
      <Sidebar name={me.data.name} canAddLessons={me.data.canAddLessons} />
      <main id="main" tabIndex={-1}>
        <Outlet />
      </main>
      {/* A new page opens at its top; Back returns to where the page was. */}
      <ScrollRestoration />
    </div>
  );
}

// Screens S1-S7 (docs/screens.md, "Screens").
export const routes: RouteObject[] = [
  { path: SIGN_IN_PATH, element: <SignInPage />, errorElement: <PageError alone /> }, // S7
  {
    element: <Layout />,
    errorElement: <PageError alone />, // the layout itself broke
    children: [
      {
        errorElement: <PageError />, // a page broke: the card takes its place, the sidebar stays
        children: [
          { path: "/", element: <DashboardPage /> }, // S5
          { path: "/lessons", element: <LessonsPage /> }, // S1
          { path: "/lessons/new", element: <AddLessonPage /> }, // S2
          { path: "/lessons/:id", element: <LessonDetailPage /> }, // S3
          { path: "/lessons/:id/quiz", element: <QuizPage /> }, // S4
          { path: "/review", element: <ReviewPage /> }, // S6
        ],
      },
    ],
  },
];

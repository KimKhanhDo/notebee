import { Navigate, Outlet, ScrollRestoration, useLocation } from "react-router";
import { useMe } from "./api/queries";
import { Loading } from "./components/Loading";
import { Sidebar } from "./components/Sidebar";
import { signInUrl } from "./features/sign-in/next";

// The page beside the sidebar; on a phone, with room for the bottom bar. A screen that needs more width
// marks its page with "data-wide", a little more with "data-medium-wide", and S3 with "data-lesson-wide"; one
// not moved to Tailwind yet sets it in its own CSS ("body:has(...) main").
// A screen whose head stays at the very top while the page scrolls marks its page with "data-flush-top".
const MAIN =
  "mx-auto w-full max-w-[44rem] has-data-lesson-wide:max-w-[60rem] has-data-medium-wide:max-w-[64rem] has-data-wide:max-w-[76rem] min-w-0 flex-1 px-4 pt-6 has-data-flush-top:pt-0 pb-[calc(96px+env(safe-area-inset-bottom))] md:px-8 md:pt-8 md:pb-12";

// Every screen but S7 needs a signed-in person: anyone else goes to S7, which remembers the page.
// When the app cannot be reached, S7 says so and offers "Try again" (S7-AC4).
export function Layout() {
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

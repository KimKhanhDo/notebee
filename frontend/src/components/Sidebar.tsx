// The sidebar (screens.md, "Sidebar"): a bar fixed at the bottom on a phone, ruled paper on the left on a
// wide screen.
import { Link, NavLink, useLocation } from "react-router";
import { Icon } from "./Icon";
import { useSignOut } from "./SignOut";
import { SIDEBAR_ITEM } from "./sidebarItem";
import { ThemeSwitch } from "./ThemeSwitch";
import "./sidebar.css";
import { PAGE_PATHS } from "../constants/pagePaths";

const LINK = `${SIDEBAR_ITEM} bg-transparent text-ink-soft hover:text-ink aria-[current=page]:bg-blue-tint aria-[current=page]:text-blue-ink md:aria-[current=page]:font-extrabold`;

// On a wide screen each item fills its ruling, above that ruling's line.
const ROW = "md:h-(--ruling) md:items-center md:pb-px";

export function Sidebar({ name, canAddLessons }: { name: string; canAddLessons: boolean }) {
  // "Lessons" is the current part on the list, a lesson and its quiz; "Add lesson" has its own item.
  const { pathname } = useLocation();
  const inLessons = pathname.startsWith(PAGE_PATHS.lessons) && pathname !== PAGE_PATHS.addLesson;
  const signOut = useSignOut();

  return (
    <>
      <nav
        className="sidebar fixed right-0 bottom-0 left-0 z-10 border-t border-rule bg-paper px-1 pt-1.5 pb-[calc(6px+env(safe-area-inset-bottom))] md:sticky md:top-0 md:right-auto md:bottom-auto md:flex md:h-screen md:flex-[0_0_15rem] md:flex-col md:overflow-y-auto md:border-t-0 md:border-r-2 md:border-r-margin-line md:px-[18px] md:pt-0"
        aria-label="Main"
      >
        <p className="my-0 ml-1.5 hidden h-(--ruling-top) items-center gap-2.5 pb-1.5 text-lg font-extrabold text-blue-ink md:flex [&_svg]:size-[26px] [&_svg]:text-blue">
          <Icon name="notebook" />
          <span>
            Note<span className="brand-bee">bee</span>
          </span>
        </p>
        <p className="my-0 ml-1.5 hidden min-h-(--ruling) items-center gap-3 text-md leading-[1.3] md:flex">
          <span
            className="grid size-[34px] place-items-center rounded-full bg-blue-tint text-base font-extrabold text-blue-ink"
            aria-hidden="true"
          >
            {Array.from(name.trim())[0]?.toUpperCase()}
          </span>
          {/* A long name wraps instead of running out of the column. */}
          <b className="min-w-0 font-extrabold wrap-anywhere text-ink">{name}</b>
        </p>
        <ul className="m-0 flex list-none justify-around p-0 md:flex-1 md:flex-col md:justify-start">
          <li className={`md:flex ${ROW}`}>
            <NavLink to={PAGE_PATHS.dashboard} end className={LINK}>
              <Icon name="home" />
              Dashboard
            </NavLink>
          </li>
          <li className={`md:flex ${ROW}`}>
            <Link to={PAGE_PATHS.lessons} className={LINK} aria-current={inLessons ? "page" : undefined}>
              <Icon name="lessons" />
              Lessons
            </Link>
          </li>
          <li className={`md:flex ${ROW}`}>
            <NavLink to={PAGE_PATHS.review} className={LINK}>
              <Icon name="review" />
              Review
            </NavLink>
          </li>
          {canAddLessons && (
            <li className={`md:flex ${ROW}`}>
              <NavLink to={PAGE_PATHS.addLesson} className={LINK}>
                <Icon name="add" />
                Add lesson
              </NavLink>
            </li>
          )}
          {/* The theme has its own row at the foot, above Sign out. The bottom bar of a phone has no room
              for it. */}
          <li className={`hidden md:mt-auto md:flex ${ROW}`}>
            <ThemeSwitch />
          </li>
          <li className={`md:flex ${ROW}`}>{signOut.button}</li>
        </ul>
        {signOut.error}
      </nav>
      {/* Outside the bar, which is a stacking context and would otherwise be dimmed too. */}
      {signOut.card}
    </>
  );
}

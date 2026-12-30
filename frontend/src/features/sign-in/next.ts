// Where S7 sends the person after signing in (screens.md, S7-AC1): the page they opened, kept in
// S7's address as `next`, or the dashboard.
import { PAGE_PATHS } from "../../constants/pagePaths";

export function signInUrl({
  pathname,
  search,
  hash = "",
}: {
  pathname: string;
  search: string;
  hash?: string;
}): string {
  const page = pathname + search + hash;
  return page === PAGE_PATHS.dashboard
    ? PAGE_PATHS.signIn
    : `${PAGE_PATHS.signIn}?${new URLSearchParams({ next: page })}`;
}

// Only a page of this app: a path starting with one "/" (not "//" or "/\", which browsers read as
// another site), and not S7 itself.
export function afterSignIn(next: string | null): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return PAGE_PATHS.dashboard;
  const path = next.split(/[?#]/)[0];
  return path === PAGE_PATHS.signIn ? PAGE_PATHS.dashboard : next;
}

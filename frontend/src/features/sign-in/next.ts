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

export const isShareLink = (next: string) => next.startsWith(PAGE_PATHS.sharedLesson(""));

// Only a page of this app: a path starting with one "/" (not "//" or "/\", which browsers read as
// another site), and not S7 itself.
export function afterSignIn(next: string | null): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return PAGE_PATHS.dashboard;
  const path = next.split(/[?#]/)[0];
  return path === PAGE_PATHS.signIn ? PAGE_PATHS.dashboard : next;
}

import type { QueryClient } from "@tanstack/react-query";
import type { DataRouter } from "react-router";
import { refresh } from "./api/queries";
import { PAGE_PATHS } from "./constants/pagePaths";
import { signInUrl } from "./features/sign-in/next";

// The session ended while the app was open (a 401 on any request): forget the person's data and
// go to S7, which remembers the page. Nothing to do on S7 itself, which expects the 401.
export function sessionEnded(router: Pick<DataRouter, "state" | "navigate">, qc: QueryClient) {
  const { location } = router.state;
  if (location.pathname === PAGE_PATHS.signIn) return;
  refresh.signedOut(qc);
  void router.navigate(signInUrl(location), { replace: true });
}

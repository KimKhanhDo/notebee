import type { QueryClient } from "@tanstack/react-query";
import type { DataRouter } from "react-router";
import { refresh } from "./api/queries";
import { PAGE_PATHS } from "./constants/pagePaths";
import { signInUrl } from "./features/sign-in/next";

export function sessionEnded(router: Pick<DataRouter, "state" | "navigate">, qc: QueryClient) {
  const { location } = router.state;
  if (location.pathname === PAGE_PATHS.signIn) return; // S7 expects the 401 itself
  refresh.signedOut(qc);
  void router.navigate(signInUrl(location), { replace: true });
}

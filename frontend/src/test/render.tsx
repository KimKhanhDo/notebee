// Screen-test helper: renders routes with a memory router, a fresh query client
// and a fresh mock db behind MSW. Test files using it need "@vitest-environment jsdom".
import { QueryClientProvider, type QueryClient } from "@tanstack/react-query";
import { createQueryClient } from "../api/queries";
import { sessionEnded } from "../sessionEnded";
import { cleanup, render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach } from "vitest";
import { createMemoryRouter, RouterProvider, type RouteObject } from "react-router";
import type { RequestHandler } from "msw";
import { createDb, KIM, type MockDb } from "../mocks/db";
import { createHandlers } from "../mocks/handlers";
import { startMockServer } from "./server";

// Node's fetch cannot resolve relative URLs, so the client and handlers use jsdom's origin.
export const origin = window.location.origin;
export const server = startMockServer(origin);
afterEach(cleanup);

interface Options {
  url?: string;
  db?: MockDb;
  overrides?: RequestHandler[]; // checked before the mock API, e.g. to force an error
  as?: string | null; // the signed-in person (KIM, FRIEND or STRANGER from mocks/db); Kim by default, null for nobody
  googleAccount?: string; // the account the mock "Sign in with Google" returns; Kim by default
}

export function renderRoutes(
  routes: RouteObject[],
  { url = "/", db = createDb(), overrides = [], as, googleAccount }: Options = {},
) {
  db.signedInId = as === undefined ? KIM : (as ?? undefined);
  server.resetHandlers(...overrides, ...createHandlers(db, origin, { googleAccount }));
  const router = createMemoryRouter(routes, { initialEntries: [url] });
  const queryClient: QueryClient = createQueryClient(() => sessionEnded(router, queryClient), {
    defaultOptions: { queries: { retry: false } },
  });
  const user = userEvent.setup();
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return { router, user, db };
}

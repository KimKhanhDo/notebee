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
  overrides?: RequestHandler[]; // checked before the mock API
  as?: string | null; // who is signed in: KIM by default, null for nobody
  googleAccount?: string; // what the mock Google sign-in returns, Kim by default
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

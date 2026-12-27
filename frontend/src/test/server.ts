// MSW server for tests that talk to the mock API: listen, reset after each test, close.
// Unhandled requests fail the test.
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll } from "vitest";
import { setApiBaseUrl } from "../api/client";

export function startMockServer(base: string) {
  const server = setupServer();
  beforeAll(() => {
    setApiBaseUrl(base);
    server.listen({ onUnhandledFrame: "error" });
  });
  afterEach(() => server.resetHandlers());
  afterAll(() => server.close());
  return server;
}

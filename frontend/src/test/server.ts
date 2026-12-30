import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll } from "vitest";
import { setApiBaseUrl } from "../api/http";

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

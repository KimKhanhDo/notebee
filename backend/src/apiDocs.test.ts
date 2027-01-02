import { describe, expect, it } from "vitest";
import { buildApp } from "./app.ts";
import { createDatabase } from "./database.ts";

// The docs need no database, so it is never connected.
const database = createDatabase("postgres://notebee:notebee@127.0.0.1:1/notebee");
const google = { clientId: "test-client-id", clientSecret: "test-client-secret" };
const logStream = { write: () => {} };

describe("the API docs", () => {
  it("show the page at /docs and list every endpoint when they are on", async () => {
    const app = buildApp({ database, google, logStream, apiDocs: true });

    const page = await app.inject("/docs");
    const answer = await app.inject("/docs/json");

    expect(page.statusCode).toBe(200);
    expect(page.headers["content-type"]).toContain("text/html");
    expect(answer.statusCode).toBe(200);
    expect(Object.keys(answer.json<{ paths: object }>().paths)).toEqual(
      expect.arrayContaining(["/api/auth/sign-in", "/api/auth/sign-out", "/api/me", "/health"]),
    );
  });

  it("are not there unless they are turned on", async () => {
    const app = buildApp({ database, google, logStream });

    for (const url of ["/docs", "/docs/json"]) {
      const answer = await app.inject(url);

      expect(answer.statusCode).toBe(404);
      expect(answer.json()).toEqual({ code: "NOT_FOUND", message: expect.any(String) });
    }
  });
});

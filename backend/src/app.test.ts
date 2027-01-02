import { QueryFailedError } from "typeorm";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { buildApp } from "./app.ts";
import { createDatabase } from "./database.ts";

const NO_DATABASE = "postgres://notebee:db-password@127.0.0.1:1/notebee"; // nothing listens on port 1

function appWith(database = createDatabase(NO_DATABASE)) {
  const lines: string[] = [];
  const google = { clientId: "", clientSecret: "" };
  const app = buildApp({ database, google, logStream: { write: (line: string) => void lines.push(line) } });
  return { app, lines };
}

// A line may be written just after the answer has arrived.
async function logged(lines: string[], count: number) {
  await vi.waitUntil(() => lines.length >= count);
  return lines.map((line) => JSON.parse(line) as Record<string, unknown>);
}

const INVALID_REQUEST = { code: "INVALID_REQUEST", message: expect.any(String) };
const SERVER_ERROR = { code: "SERVER_ERROR", message: expect.any(String) };

describe("GET /health", () => {
  it("answers ok when the database answers", async () => {
    const database = createDatabase(process.env.DATABASE_URL!);
    await database.initialize();
    try {
      const answer = await appWith(database).app.inject("/health");

      expect(answer.statusCode).toBe(200);
      expect(answer.json()).toEqual({ status: "ok" });
    } finally {
      await database.destroy();
    }
  });

  it("answers SERVER_ERROR without a database, with nothing of the database's message", async () => {
    const answer = await appWith().app.inject("/health");

    expect(answer.statusCode).toBe(500);
    expect(answer.json()).toEqual(SERVER_ERROR);
    expect(answer.body).not.toMatch(/Driver not Connected|ECONNREFUSED|127\.0\.0\.1|db-password/);
  });
});

describe("a refused request", () => {
  it("names the field that breaks the route's schema", async () => {
    const { app } = appWith();
    app.post("/test/profile", { schema: { body: z.object({ nickname: z.string() }) } }, async () => ({}));

    const answer = await app.inject({ method: "POST", url: "/test/profile", payload: { nickname: 5 } });

    expect(answer.statusCode).toBe(400);
    expect(answer.json()).toEqual({ code: "INVALID_REQUEST", message: expect.stringContaining("nickname") });
  });

  it("answers INVALID_REQUEST for JSON that cannot be read", async () => {
    const { app } = appWith();
    app.post("/test/profile", async () => ({}));

    const answer = await app.inject({
      method: "POST",
      url: "/test/profile",
      headers: { "content-type": "application/json" },
      payload: "{ not json",
    });

    expect(answer.statusCode).toBe(400);
    expect(answer.json()).toEqual(INVALID_REQUEST);
  });

  it("answers NOT_FOUND for an unknown path", async () => {
    const answer = await appWith().app.inject("/nothing-here");

    expect(answer.statusCode).toBe(404);
    expect(answer.json()).toEqual({ code: "NOT_FOUND", message: expect.any(String) });
  });

  it.each([
    ["cannot be read", "/test/lessons/typed-by-minh-%zz"],
    ["has a part that is too long", `/test/lessons/${"typed-by-minh-".repeat(10)}`],
  ])("keeps the address out of the answer and the log when it %s", async (_, url) => {
    const { app, lines } = appWith();
    app.get("/test/lessons/:lessonId", async () => ({}));

    const answer = await app.inject(url);

    expect(answer.statusCode).toBe(400);
    expect(answer.json()).toEqual(INVALID_REQUEST);
    expect(answer.body).not.toContain("typed-by-minh");

    const entries = await logged(lines, 1);
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({ reqId: expect.any(String), method: "GET", status: 400, ms: expect.any(Number) });
    expect(entries[0]).not.toHaveProperty("route");
    expect(lines[0]).not.toContain("typed-by-minh");
  });
});

describe("an answer", () => {
  it("leaves out a field that is not in the route's answer schema", async () => {
    const { app } = appWith();
    const row = { name: "Kim", passwordHash: "never-send-this" };
    app.get("/test/me", { schema: { response: { 200: z.object({ name: z.string() }) } } }, async () => row);

    const answer = await app.inject("/test/me");

    expect(answer.statusCode).toBe(200);
    expect(answer.json()).toEqual({ name: "Kim" });
  });
});

describe("a POST with a form body", () => {
  // What axios sends for a POST without a body.
  const FORM = { "content-type": "application/x-www-form-urlencoded" };

  it("reaches its route as a request without a body when the form is empty", async () => {
    const { app } = appWith();
    app.post("/test/sign-out", (request, reply) => reply.send({ hasBody: request.body !== undefined }));

    const answer = await app.inject({
      method: "POST",
      url: "/test/sign-out",
      headers: { ...FORM, "content-length": "0" },
    });

    expect(answer.statusCode).toBe(200);
    expect(answer.json()).toEqual({ hasBody: false });
  });

  it("is refused when the form has something in it", async () => {
    const { app } = appWith();
    app.post("/test/sign-out", async () => ({}));

    const answer = await app.inject({ method: "POST", url: "/test/sign-out", headers: FORM, payload: "a=1" });

    expect(answer.statusCode).toBe(400);
    expect(answer.json()).toEqual(INVALID_REQUEST);
  });
});

describe("the log", () => {
  it("has one line for a request, with the route's pattern instead of the address", async () => {
    const { app, lines } = appWith();
    app.get("/test/lessons/:lessonId", async () => ({}));

    await app.inject("/test/lessons/typed-by-minh?search=also-typed");

    const entries = await logged(lines, 1);
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      reqId: expect.any(String),
      method: "GET",
      route: "/test/lessons/:lessonId",
      status: 200,
      ms: expect.any(Number),
    });
    expect(lines[0]).not.toMatch(/typed-by-minh|also-typed/);
  });

  it("has one line without a route or the address for an unknown path", async () => {
    const { app, lines } = appWith();

    await app.inject("/typed-by-minh");

    const entries = await logged(lines, 1);
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({ method: "GET", status: 404 });
    expect(entries[0]).not.toHaveProperty("route");
    expect(lines[0]).not.toContain("typed-by-minh");
  });

  it("records an unexpected error without the extra values it carries", async () => {
    const { app, lines } = appWith();
    app.get("/test/broken", async () => {
      const fromDatabase = Object.assign(new Error("duplicate key"), { detail: "secret-detail" });
      throw new QueryFailedError("SELECT 'secret-query'", ["secret-parameter"], fromDatabase);
    });

    const answer = await app.inject("/test/broken");

    expect(answer.statusCode).toBe(500);
    expect(answer.json()).toEqual(SERVER_ERROR);
    expect(answer.body).not.toContain("duplicate key");

    const entries = await logged(lines, 2);
    expect(entries).toHaveLength(2);
    const requestLine = entries.find((entry) => "status" in entry);
    const errorLine = entries.find((entry) => "error" in entry);
    expect(requestLine).toMatchObject({ route: "/test/broken", status: 500 });
    expect(errorLine?.reqId).toBe(requestLine?.reqId);
    expect(errorLine?.error).toEqual({ name: "QueryFailedError", message: "duplicate key", stack: expect.any(String) });
    expect(lines.join()).not.toContain("secret-");
  });
});

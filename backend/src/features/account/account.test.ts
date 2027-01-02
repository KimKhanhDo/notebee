import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import type { FastifyInstance, LightMyRequestResponse } from "fastify";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { parse } from "yaml";
import { buildApp } from "../../app.ts";
import { createDatabase } from "../../database.ts";

const GOOGLE = { clientId: "test-client-id", clientSecret: "hush-client-secret" };
const DAY = 24 * 60 * 60 * 1000; // milliseconds
const SESSION_COOKIE = {
  name: "session",
  path: "/",
  httpOnly: true,
  secure: true,
  sameSite: "Lax",
  maxAge: 30 * 24 * 60 * 60, // seconds
};
const NOT_SIGNED_IN = { code: "NOT_SIGNED_IN", message: expect.any(String) };

const database = createDatabase(process.env.DATABASE_URL!);
beforeAll(async () => {
  await database.initialize();
});
afterAll(async () => {
  await database.destroy();
});

// What Google's token address answers for each one-time code.
const codes = new Map<string, () => Promise<Response>>();
let sentToGoogle: { url: string; method: string; type: string | null; form: Record<string, string> }[] = [];

async function standInForGoogle(input: string | URL | Request, init?: RequestInit): Promise<Response> {
  const request = new Request(input, init);
  const form = Object.fromEntries(new URLSearchParams(await request.text()));
  sentToGoogle.push({ url: request.url, method: request.method, type: request.headers.get("content-type"), form });

  if (form.client_id !== GOOGLE.clientId || form.client_secret !== GOOGLE.clientSecret) {
    return Response.json({ error: "invalid_client" }, { status: 401 });
  }
  const answer = codes.get(form.code ?? "");
  return answer ? answer() : Response.json({ error: "invalid_grant" }, { status: 400 });
}

beforeEach(() => {
  sentToGoogle = [];
  vi.stubGlobal("fetch", standInForGoogle);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

type GoogleAccount = { sub: string; name: string; given_name?: string; email: string };

function newAccount(): GoogleAccount {
  const sub = randomUUID();
  return { sub, name: "Đỗ Kim Khánh", given_name: "Khánh", email: `${sub}@example.com` };
}

const part = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");

function idToken(account: GoogleAccount): string {
  const claims = { iss: "https://accounts.google.com", aud: GOOGLE.clientId, iat: 1767225600, exp: 4102444800 };
  return `${part({ alg: "RS256", typ: "JWT" })}.${part({ ...claims, ...account })}.signature`;
}

function codeAnswering(answer: () => Promise<Response>): string {
  const code = `hush-code-${randomUUID()}`;
  codes.set(code, answer);
  return code;
}

function codeFor(account: GoogleAccount): string {
  return codeAnswering(async () =>
    Response.json({ access_token: "hush-access-token", token_type: "Bearer", id_token: idToken(account) }),
  );
}

function newApp() {
  const lines: string[] = [];
  const logStream = { write: (line: string) => void lines.push(line) };
  return { app: buildApp({ database, google: GOOGLE, logStream }), lines };
}

function signIn(app: FastifyInstance, code: string) {
  return app.inject({ method: "POST", url: "/api/auth/sign-in", payload: { code } });
}

function signOut(app: FastifyInstance, token?: string) {
  return app.inject({ method: "POST", url: "/api/auth/sign-out", cookies: token ? { session: token } : {} });
}

function getMe(app: FastifyInstance, token?: string) {
  return app.inject({ url: "/api/me", cookies: token ? { session: token } : {} });
}

function sessionCookie(answer: LightMyRequestResponse) {
  return answer.cookies.find((cookie) => cookie.name === "session");
}

async function signedIn(app: FastifyInstance, account = newAccount()) {
  const answer = await signIn(app, codeFor(account));
  expect(answer.statusCode).toBe(200);
  return { person: answer.json<{ id: string }>(), token: sessionCookie(answer)!.value };
}

async function setSessionEnd(userId: string, fromNow: number): Promise<void> {
  await database.query("UPDATE sessions SET expires_at = $1 WHERE user_id = $2", [
    new Date(Date.now() + fromNow),
    userId,
  ]);
}

async function expectOneSessionEndingIn30Days(userId: string): Promise<void> {
  const rows = await database.query<{ expires_at: Date }[]>("SELECT expires_at FROM sessions WHERE user_id = $1", [
    userId,
  ]);
  expect(rows).toHaveLength(1);
  expect(Math.abs(rows[0].expires_at.getTime() - (Date.now() + 30 * DAY))).toBeLessThan(5 * 60 * 1000);
}

async function rowCounts() {
  const rows = await database.query<object[]>(
    "SELECT (SELECT count(*) FROM users) AS users, (SELECT count(*) FROM sessions) AS sessions",
  );
  return rows[0];
}

type ContractResponse = { $ref?: string; content?: { "application/json": { schema: { $ref: string } } } };
type Contract = {
  paths: Record<string, Record<string, { responses: Record<string, ContractResponse> }>>;
  components: { responses: Record<string, ContractResponse> };
};

const contract = parse(readFileSync(new URL("../../../../docs/openapi.yaml", import.meta.url), "utf8")) as Contract;
const ajv = new Ajv2020({ strict: false });
addFormats.default(ajv);
ajv.addSchema(contract, "contract");

function expectToMatchContract(answer: LightMyRequestResponse, path: string, method: "get" | "post"): void {
  const { responses } = contract.paths[path][method];
  let response = responses[answer.statusCode] ?? responses.default;
  if (response.$ref) response = contract.components.responses[response.$ref.split("/").at(-1)!];

  ajv.validate({ $ref: `contract${response.content!["application/json"].schema.$ref}` }, answer.json());
  expect(ajv.errors).toBeNull();
}

describe("POST /api/auth/sign-in", () => {
  it("makes the account at the first sign-in, answers the person and sets a 30-day session cookie", async () => {
    const { app } = newApp();
    const account = newAccount();
    const code = codeFor(account);

    const answer = await signIn(app, code);

    expect(answer.statusCode).toBe(200);
    expectToMatchContract(answer, "/api/auth/sign-in", "post");
    const person = { id: expect.any(String), name: account.name, firstName: "Khánh", email: account.email };
    expect(answer.json()).toEqual(person);
    expect(sessionCookie(answer)).toMatchObject(SESSION_COOKIE);
    expect(sentToGoogle).toEqual([
      {
        url: "https://oauth2.googleapis.com/token",
        method: "POST",
        type: expect.stringContaining("application/x-www-form-urlencoded"),
        form: expect.objectContaining({ code, grant_type: "authorization_code", redirect_uri: "postmessage" }),
      },
    ]);

    const { id } = answer.json<{ id: string }>();
    const saved = await database.query("SELECT id, name, first_name, email FROM users WHERE google_id = $1", [
      account.sub,
    ]);
    expect(saved).toEqual([{ id, name: account.name, first_name: "Khánh", email: account.email }]);
    await expectOneSessionEndingIn30Days(id);
  });

  it("uses the full name as the first name when Google has no given name", async () => {
    const { app } = newApp();
    const { given_name: _, ...account } = newAccount();

    const answer = await signIn(app, codeFor(account));

    expect(answer.statusCode).toBe(200);
    expect(answer.json()).toMatchObject({ name: account.name, firstName: account.name });
  });

  it("keeps the id and the names at a later sign-in, and takes the new email", async () => {
    const { app } = newApp();
    const account = newAccount();
    const { person } = await signedIn(app, account);
    const email = `new-${account.sub}@example.com`;

    const answer = await signIn(app, codeFor({ ...account, name: "Kim Do", given_name: "Kim", email }));

    expect(answer.statusCode).toBe(200);
    expect(answer.json()).toEqual({ id: person.id, name: account.name, firstName: "Khánh", email });
  });

  it("makes one account from two first sign-ins at once", async () => {
    const { app } = newApp();
    const account = newAccount();

    const answers = await Promise.all([signIn(app, codeFor(account)), signIn(app, codeFor(account))]);

    expect(answers.map((answer) => answer.statusCode)).toEqual([200, 200]);
    expect(answers[0].json().id).toBe(answers[1].json().id);
  });

  it("answers GOOGLE_SIGN_IN_FAILED for a code Google refuses, without a cookie or anything saved", async () => {
    const { app } = newApp();
    const before = await rowCounts();

    const answer = await signIn(app, "a-code-google-does-not-know");

    expect(answer.statusCode).toBe(401);
    expectToMatchContract(answer, "/api/auth/sign-in", "post");
    expect(answer.json()).toEqual({ code: "GOOGLE_SIGN_IN_FAILED", message: expect.any(String) });
    expect(answer.cookies).toEqual([]);
    expect(await rowCounts()).toEqual(before);
  });

  // An id_token without `sub`, so nobody knows whose it is.
  const strangeIdToken = `${part({ alg: "RS256" })}.${part({ name: "Kim", email: "hush-email@example.com" })}.signature`;

  it.each<[string, (code: string) => Promise<Response>]>([
    [
      "answers another error",
      async (code) =>
        Response.json(
          { error: "internal_failure", error_description: `${code} ${GOOGLE.clientSecret}` },
          { status: 500 },
        ),
    ],
    [
      "does not answer",
      async () => {
        throw new TypeError("fetch failed");
      },
    ],
    ["answers something that is not JSON", async () => new Response("hush-access-token <html>")],
    [
      "answers an id_token without an account id",
      async () => Response.json({ access_token: "hush-access-token", id_token: strangeIdToken }),
    ],
  ])("answers SERVER_ERROR, with no code, secret or token, when Google %s", async (_, googleAnswer) => {
    const { app, lines } = newApp();
    const code: string = codeAnswering(() => googleAnswer(code));

    const answer = await signIn(app, code);

    expect(answer.statusCode).toBe(500);
    expectToMatchContract(answer, "/api/auth/sign-in", "post");
    expect(answer.json()).toEqual({ code: "SERVER_ERROR", message: expect.any(String) });
    expect(answer.cookies).toEqual([]);

    // The request's line is the last one, and may be written just after the answer has arrived.
    await vi.waitUntil(() => lines.some((line) => line.includes('"status":500')));
    for (const text of [answer.body, lines.join()]) {
      expect(text).not.toContain("hush-");
      expect(text).not.toContain(strangeIdToken);
    }
  });

  it.each([
    ["without a code", {}],
    ["with an empty code", { code: "" }],
    ["with a code of 257 characters", { code: "x".repeat(257) }],
  ])("answers INVALID_REQUEST %s, without asking Google", async (_, payload) => {
    const { app } = newApp();

    const answer = await app.inject({ method: "POST", url: "/api/auth/sign-in", payload });

    expect(answer.statusCode).toBe(400);
    expectToMatchContract(answer, "/api/auth/sign-in", "post");
    expect(answer.json()).toEqual({ code: "INVALID_REQUEST", message: expect.any(String) });
    expect(sentToGoogle).toEqual([]);
  });

  it("passes a code of 256 characters on to Google", async () => {
    const { app } = newApp();
    const code = "x".repeat(256);

    await signIn(app, code);

    expect(sentToGoogle.map((request) => request.form.code)).toEqual([code]);
  });
});

describe("GET /api/me", () => {
  it("answers each person with only themselves, even when two accounts share an email", async () => {
    const { app } = newApp();
    const kim = newAccount();
    const minh = { ...newAccount(), name: "Trần Minh", given_name: "Minh", email: kim.email };
    const first = await signedIn(app, kim);
    const second = await signedIn(app, minh);

    const kimsAnswer = await getMe(app, first.token);
    const minhsAnswer = await getMe(app, second.token);

    expect(kimsAnswer.statusCode).toBe(200);
    expectToMatchContract(kimsAnswer, "/api/me", "get");
    expect(kimsAnswer.json()).toEqual({ id: first.person.id, name: kim.name, firstName: "Khánh", email: kim.email });
    expect(minhsAnswer.json()).toEqual({ id: second.person.id, name: minh.name, firstName: "Minh", email: kim.email });
    expect(second.person.id).not.toBe(first.person.id);
  });

  it.each([
    ["without a cookie", undefined],
    ["with an unknown cookie", "a-token-nobody-was-given"],
  ])("answers NOT_SIGNED_IN %s", async (_, token) => {
    const { app } = newApp();

    const answer = await getMe(app, token);

    expect(answer.statusCode).toBe(401);
    expectToMatchContract(answer, "/api/me", "get");
    expect(answer.json()).toEqual(NOT_SIGNED_IN);
  });

  it("answers NOT_SIGNED_IN when the session has expired", async () => {
    const { app } = newApp();
    const { person, token } = await signedIn(app);
    await setSessionEnd(person.id, -DAY);

    const answer = await getMe(app, token);

    expect(answer.statusCode).toBe(401);
    expect(answer.json()).toEqual(NOT_SIGNED_IN);
  });

  it("moves the session's end to 30 days from now and sends the cookie again", async () => {
    const { app } = newApp();
    const { person, token } = await signedIn(app);
    await setSessionEnd(person.id, DAY);

    const answer = await getMe(app, token);

    expect(answer.statusCode).toBe(200);
    expect(sessionCookie(answer)).toMatchObject({ ...SESSION_COOKIE, value: token });
    await expectOneSessionEndingIn30Days(person.id);
  });
});

describe("POST /api/auth/sign-out", () => {
  it("ends this session only, not the same person's other one, and clears the cookie", async () => {
    const { app } = newApp();
    const account = newAccount();
    const phone = await signedIn(app, account);
    const laptop = await signedIn(app, account);

    const answer = await signOut(app, phone.token);

    expect(answer.statusCode).toBe(204);
    const cleared = sessionCookie(answer);
    expect(cleared).toMatchObject({ value: "", path: "/" });
    expect(cleared?.maxAge === 0 || cleared!.expires!.getTime() < Date.now()).toBe(true);
    expect((await getMe(app, phone.token)).statusCode).toBe(401);
    expect((await getMe(app, laptop.token)).statusCode).toBe(200);
  });

  it("answers 204 when nobody is signed in, and when signing out again", async () => {
    const { app } = newApp();
    const { token } = await signedIn(app);
    await signOut(app, token);

    expect((await signOut(app)).statusCode).toBe(204);
    expect((await signOut(app, token)).statusCode).toBe(204);
  });
});

describe("the database", () => {
  it("holds the session's token nowhere in readable form", async () => {
    const { app } = newApp();
    const { person, token } = await signedIn(app);
    const bytes = Buffer.from(token, "base64url");

    const users = await database.query("SELECT * FROM users WHERE id = $1", [person.id]);
    const sessions = await database.query<{ token_hash: string }[]>("SELECT * FROM sessions WHERE user_id = $1", [
      person.id,
    ]);

    expect(token).toMatch(/^[\w-]{43}$/); // 32 bytes in base64url
    expect(sessions).toHaveLength(1);
    const stored = JSON.stringify([users, sessions]);
    for (const readable of [token, bytes.toString("base64"), bytes.toString("hex")]) {
      expect(stored).not.toContain(readable);
    }
    // What someone reads in the database does not sign them in.
    expect((await getMe(app, sessions[0].token_hash)).statusCode).toBe(401);
  });
});

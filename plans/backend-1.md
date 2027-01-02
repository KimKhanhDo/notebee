# Backend 1: a server and a database that start with one command

**Goal:** `docker compose up --build` in the root of the project starts PostgreSQL and the server, and every pull request checks the server as it checks the frontend. The app and its mock do not change. Kim approved this on 2/1/2027, with Fastify, Zod and TypeORM.

**From the docs:** [backend.md](../docs/standards/backend.md) ("Requests and answers", "Logs", "Tests"), [general.md](../docs/standards/general.md) ("Secrets and private data", "Pull requests"), `ApiError` and `ErrorCode` in [openapi.yaml](../docs/openapi.yaml), the table of errors in [api-contract.md](../docs/api-contract.md).

## Changes

Built in two steps, because the tests need something to run in. **Step A, the empty package (coder):** everything in `backend/` that is settings, and `compose.yaml` with `db` only. **Step B, after the tests (coder):** the rest.

In `backend/`, an npm package of its own (ES modules, Node 24, TypeScript 7, the same versions of Vitest, Oxlint and Prettier as the frontend). Imports end in `.ts`, with `rewriteRelativeImportExtensions`. `npm run build` writes `dist/` without the tests. Scripts are named as in the frontend: `format`, `format:check`, `lint`, `lint:fix`, `typecheck`, `test`, `build`, and `start`.

- `src/config.ts`: `readConfig(env)` checks `DATABASE_URL` (required) and `PORT` (3000 when missing) with Zod. An error names the variable, never its value.
- `src/database.ts`: `createDatabase(url)` returns a TypeORM `DataSource` for PostgreSQL, not connected yet, with `synchronize` off.
- `src/app.ts`: `buildApp({ database, logStream? })` returns the Fastify app itself, not a promise, not listening. `logStream` is `{ write(line: string): void }`, standard output when missing. An empty body sent as `application/x-www-form-urlencoded` counts as no body: the frontend's axios sends a POST without a body that way (sign out, "Create quiz"). With something in it, it is refused like any other 4xx. Zod checks requests and shapes answers through `fastify-type-provider-zod`. A caller can still add routes to it.
- `src/health.ts`: `GET /health` runs `SELECT 1` and answers `200 { "status": "ok" }`. It is for people and the host, not the frontend, so it sits outside `/api` and is not in the contract. It is not a feature, so it has no layers.
- `src/errors.ts`: every failure answers `{ code, message }`:
  - a request Zod or Fastify refuses (any 4xx, such as JSON that cannot be read): `400 INVALID_REQUEST`, and for Zod the message names the field;
  - an address that cannot be read (`/%zz`) or has a part that is too long: `400 INVALID_REQUEST` too. Fastify answers these outside its error handler, so they go through its `frameworkErrors` option. The message does not repeat the address;
  - an unknown path: `404 NOT_FOUND`;
  - anything else, `/health` without a database included: `500 SERVER_ERROR` with a fixed message.
- `src/logging.ts`: one JSON line per request, instead of Fastify's two, with `reqId`, `method`, `route`, `status` and `ms`. `route` is the pattern (`/api/lessons/:lessonId`), never the address, which can hold what a person typed; it is left out when no route matches or the address cannot be read. An unexpected error gets a line of its own with the same `reqId` and `error: { name, message, stack }` and nothing else: TypeORM's errors also carry the values of the query. Fastify's `disableRequestLogging` is deprecated: see `logController`.
- `src/main.ts`: reads the config, connects, listens on `0.0.0.0`. On `SIGTERM` and `SIGINT` it closes the app, then the database.
- `.env.example`, `.oxlintrc.json` (the frontend's rules without React, CSS and its import rules), `.prettierrc.json`, `.prettierignore`, `vitest.config.ts` (sets `DATABASE_URL` to the database of `compose.yaml` unless it is set already).
- `Dockerfile` and `.dockerignore`: `node:24-alpine`, build and run stages, only production packages in the last one, run as `node`.

Around it:

- `compose.yaml` in the root, project name `notebee`: `db` (`postgres:18-alpine`, with a health check over TCP, because on a first start a temporary PostgreSQL answers on the socket only, and a named volume on `/var/lib/postgresql`, where version 18 keeps its data) and `server` (waits until `db` is healthy, with a health check on `/health`, so that `--wait` means it answers). Ports only on `127.0.0.1`: 3000, and 5433 for the database, so that it does not clash with a PostgreSQL already on the computer. Its password is for this local database only, and a comment says so.
- `.github/workflows/checks.yml`: a job `Backend` next to `Frontend`: install, formatting, lint, types, `docker compose up --build --detach --wait`, tests, then `/health` of the running server. It carries the same comment about its name as `Frontend`. It takes more than a minute, so on a pull request it runs only when `backend/`, `compose.yaml`, `docs/openapi.yaml` or `checks.yml` changes: a small job finds that out, and `Backend` is skipped with `if`, which counts as passed. On `main` it always runs.
- `.gitignore`: `.env`. `backend/.dockerignore` too.
- `.claude/hooks/after-edit.mjs`: formats, lints and type-checks files in `backend/` too, with the tools of that folder.

Docs, by the leader: backend.md (the chosen tools, what an error message may hold in "Logs", "Before a pull request", `/health`), ADR 0012, README, CLAUDE.md, the rule that protects `main` (`Backend` required, after asking Kim), roadmap (also: `GET /api/ai-usage` into Backend 3, saving and removing an AI key into Backend 8), log.

**Tidy up:** nothing else in these files breaks the standards.

## Done when

1. `/health` answers `200 { "status": "ok" }` with a real database, and `500 SERVER_ERROR` without one, with nothing of the database's own message in the answer.
2. A body that breaks a route's Zod schema answers `400 INVALID_REQUEST` and names the field.
3. JSON that cannot be read answers `400 INVALID_REQUEST`.
4. An unknown path answers `404 NOT_FOUND`.
5. A field that is not in a route's answer schema is not sent.
6. A request writes one log line, with the route pattern and without the value in the address.
7. An unexpected error is logged without the extra values it carries.
8. Without `DATABASE_URL` the config is refused, naming it.
9. `/%zz` answers `400 INVALID_REQUEST`, without the address in the message, and writes one log line without it.
10. A POST with an empty form body reaches its route.
11. By hand: from nothing, `docker compose up --build` leads to a working `/health`; stopping takes less than 3 seconds; the hook reports a lint mistake in `backend/`.

## Tests

`backend/src/app.test.ts` for 1 to 7, 9 and 10, through `app.inject`. Tests for 2, 5, 6, 7 and 10 add a small route of their own. Only 1 needs the database, the rest take a `DataSource` that never connects. `backend/src/config.test.ts` for 8. 11 has no test: the job on GitHub starts the whole thing anyway.

The new job is worth the wait: it is the only thing that shows the one command works.

## Not in this piece

Tables, migrations and a test database of its own: they come with the first table, in Backend 2. Anything under `/api`, and checking answers against `openapi.yaml`. Connecting the frontend. Hosting.

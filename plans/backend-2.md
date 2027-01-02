# Backend 2: sign in with Google

**Goal:** the server knows who is asking. A person signs in with Google, gets an account the first time, and stays signed in until 30 days after the last use. Kim can try every finished endpoint on a page at `/docs`. The frontend stays on the mock until Backend 8.

**From the docs:** [openapi.yaml](../docs/openapi.yaml) (`signIn`, `signOut`, `getMe`), [api-contract.md](../docs/api-contract.md) "Signing in", "Who sees and changes what", "Errors"; [backend.md](../docs/standards/backend.md).

**Agreed with Kim on 2/1/2027:** sessions in the database, no JWT. In the database and the server's code a learner is a `user`. The two tables below. Names come from Google at the first sign-in only, so that a name edited later is not overwritten; the email follows Google at every sign-in. The page at `/docs` exists on Kim's computer only and has a "Sign in with Google" button.

## Tables

Snake case, plural, every column `NOT NULL`, times `timestamptz`.

- `users`: `id` uuid primary key, `google_id` text unique, `name` text, `first_name` text, `email` text (not unique), `created_at`.
- `sessions`: `token_hash` text primary key, `user_id` uuid to `users.id` with `ON DELETE CASCADE` and an index, `expires_at`, `created_at`.

## Changes, in `backend/`

- `src/features/account/`: `accountRoutes.ts`, `accountService.ts`, `accountRepository.ts`, `user.ts` and `session.ts` (TypeORM classes, explicit column types, so only `experimentalDecorators` is needed), `google.ts`.
- `google.ts`: `readGoogleAccount(google, code)` sends the code to `https://oauth2.googleapis.com/token` with the global `fetch` (form body, `grant_type=authorization_code`, `redirect_uri=postmessage`, a time limit of 10 seconds). It reads `sub`, `name`, `given_name` and `email` from the payload of the `id_token`, checked with Zod. The signature needs no check, because the token comes straight from Google over HTTPS (OpenID Connect Core, 3.1.3.7). `invalid_grant` means Google refused the code: null. Anything else (another error, no answer, a strange answer) throws, and the message never holds the code, the secret or a token.
- Sign in: one `INSERT ... ON CONFLICT (google_id) DO UPDATE` of the email only, so that two first sign-ins at once make one account. The token is 32 random bytes (base64url); only its SHA-256 is stored.
- Cookie `session`: `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`, `Max-Age` 30 days. Package: `@fastify/cookie`.
- `requireUser`, in `requireUser.ts`: an `onRequest` hook that later features reuse. It finds the session that has not expired, moves `expires_at` to 30 days from now, sends the cookie again and sets `request.user`. Otherwise `401 NOT_SIGNED_IN`. Services return null for a refusal; the routes turn it into the status and code.
- Sign out: deletes this session only, clears the cookie, answers 204, also when nobody is signed in.
- `src/migrations/`: one migration for both tables. `createDatabase` lists the classes and migrations; `main.ts` runs the migrations before it listens.
- `config.ts`: `readConfig` returns `{ databaseUrl, port, google: { clientId, clientSecret }, apiDocs }` from `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` (both `""` when missing, so the server still starts on GitHub and sign-in answers 500) and `API_DOCS` (`"true"` turns it on; default off).
- `app.ts`: `buildApp({ database, google, apiDocs = false, logStream })`. It stays synchronous: the routes, `/health` too, are added inside a plugin that is registered after swagger, which only sees routes added later.
- `src/apiDocs.ts`: `@fastify/swagger` and `@fastify/swagger-ui` at `/docs`, made from the Zod schemas of the routes, so an endpoint appears once it is built. A small script on the page adds the button (Google's `accounts.google.com/gsi/client`, `initCodeClient`, `ux_mode: "popup"`, scope `openid email profile`), sends the code to `/api/auth/sign-in` and says who is signed in, or that it failed. Without a client id it says to fill in `.env`.
- `compose.yaml`: passes the two Google values from `.env` in the root, empty when missing, and `API_DOCS: "true"`. New `.env.example` in the root with the two names; `backend/.env.example` gets all three.
- Tests use a database of their own, `notebee_test`, always: `vitest.config.ts` points to it, and `vitest.global-setup.ts` beside it makes it when missing, empties it and runs the migrations. New development packages: `ajv`, `ajv-formats`, `yaml`. `tsconfig.json` gets `experimentalDecorators` and includes the new setup file.

**Tidy up:** nothing in these files breaks the standards.

## Done when

1. The first sign-in answers 200 with the person in the contract's shape, saves the user and sets the cookie with the attributes above.
2. Without `given_name`, `firstName` is the full name.
3. A second sign-in with the same Google account and a new name and email keeps the id and the names, and takes the new email.
4. A code Google refuses answers `401 GOOGLE_SIGN_IN_FAILED`, sets no cookie and saves nothing. Another failure at Google answers `500 SERVER_ERROR`, and neither the answer nor the log holds the code, the client secret or a token.
5. A missing `code` answers `400 INVALID_REQUEST`.
6. `GET /api/me` answers the person whose cookie it is: two people signed in each get only themselves. Without a cookie, with an unknown one or an expired session: `401 NOT_SIGNED_IN`.
7. Using a session that ends tomorrow moves its end to 30 days from now and sends the cookie again.
8. Signing out ends this session and not the same person's other one, and clears the cookie. Signed out already: 204 too.
9. The database holds the token nowhere in readable form.
10. `/docs/json` lists `/api/auth/sign-in`, `/api/auth/sign-out`, `/api/me` and `/health` when `apiDocs` is on, and `/docs` answers `404 NOT_FOUND` when it is off.
11. By hand: `docker compose up --build --wait` works without `.env`, on an empty and on an existing database.
12. By hand, with the Google client only Kim can make: at `http://localhost:3000/docs`, signing in shows who is signed in, and `GET /api/me` then answers that person. A failed sign-in says so. Without a client id the page says to fill in `.env`.

**Tests:** `src/features/account/account.test.ts` for 1 to 9, through `app.inject` with the real test database and Google's answer played by a stubbed `fetch`; each test makes its own Google ids. For 6 and 7 a test changes `sessions.expires_at` in the database, found by `user_id`, and allows a small margin on the new end; no frozen clock. Answers with a body are checked against `docs/openapi.yaml` with Ajv (a small function in that file). `src/apiDocs.test.ts` for 10. `config.test.ts` and the `appWith` of `app.test.ts` follow the new shapes. No new check on GitHub.

**Not in this piece:** the frontend's real Google button (Backend 8), editing one's name, `updated_at`, date of birth, removing old sessions, AI usage and keys.

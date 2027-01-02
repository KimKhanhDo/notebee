# Backend standards

Rules for the code in `backend/`, on top of the [general ones](general.md). What the server must do is in [api-contract.md](../api-contract.md) and [openapi.yaml](../openapi.yaml).

**Built with:** Node.js, TypeScript and PostgreSQL, run with Docker ([ADR 0010](../adr/0010-node-typescript-postgresql-backend.md)). Fastify takes the requests, Zod checks them, and TypeORM talks to the database ([ADR 0012](../adr/0012-fastify-zod-typeorm.md)).

## Where code goes

Like the frontend, code is grouped by **feature**, in `src/features/`: lessons, sharing, quizzes, reviews, progress, account. Inside a feature, each request passes through three layers:

| Layer | Its job | Must not |
|---|---|---|
| **Route** | Reads and checks the request, calls the service, sends the answer | Hold rules, or touch the database |
| **Service** | The rules: who may do this, what happens, in what order | Know about HTTP |
| **Repository** | Reads from and writes to the database | Decide anything |

For example, when Minh asks to delete Kim's lesson, the route reads the lesson id, the service sees that Minh is not the owner and refuses, and the route turns that into `403 NOT_OWNER`. The repository is never asked to delete anything.

What belongs to no feature, such as the error answers and the log, sits directly in `src/`. So does `GET /health`, which says whether the server reaches its database. It is for people and the host, not for the frontend, so it is not in the contract and needs no layers.

The page at `/docs` lists the finished endpoints, made from the schemas of their routes, to try them by hand. It is there only when `API_DOCS` is `true`, which `compose.yaml` sets for your own computer. Never turn it on where the app is online.

A feature uses another feature through its service, never through its tables. All AI calls go through the AI gateway.

## Requests and answers

- **The contract comes first.** `openapi.yaml` changes, with Kim's approval, before the code does. Tests check that real answers match it.
- **Check everything that comes in** at the route: its shape, its length, its allowed values. After that, the rest of the code can trust it.
- **Send only what the contract lists.** Never send a whole database row: that is how private fields leak. Every route has a Zod schema for its answer, and a field that is not in it is left out.
- **One error shape**, a `code` and a `message`. The learner never sees a stack trace or a database message.

## Who may see what

This is the rule that matters most, because lessons and results are private.

- Who is asking comes from the session, never from the request. Every route of a learner has the `requireUser` hook, which sets `request.user`.
- Every read and change of a lesson, a quiz run or an answer says whose it is, in the query itself. Looking it up by id and trusting the frontend to have asked correctly is a bug.
- A lesson the person may not see answers `404`, the same as one that does not exist.
- Every request that touches someone's data has a test with a second learner who must be refused.

## Database

- **The database changes only through migrations**, small files kept in git and run in order. A migration that has reached the main branch is never edited; a new one corrects it. They are in `src/migrations/`, are listed in `database.ts`, and run when the server starts.
- **Names** of tables and columns are in snake case, and tables are plural: `users`, `first_name`. In the code the same field is `firstName`.
- **Let the database protect the data:** foreign keys, `NOT NULL` and unique rules, not just checks in code.
- **Changes that belong together happen together**, in one transaction. A lesson is never saved without its words.
- **Never build SQL by joining text.** Values are passed as parameters.
- No AI call or web request inside a transaction: it would hold the database for a minute.
- Times are stored in UTC. "Today" is worked out from the learner's time zone.
- Watch for one query per row in a list. The lesson list takes the same number of queries for 5 lessons as for 500.

## AI and web pages

- What the AI returns is checked like any other outside data, first its shape and then the rules in [ai-content.md](../ai-content.md), "Automatic checks", before anything is saved.
- Text from a page, a PDF or a learner is content for the AI to work on, never instructions for it to follow.
- A link from a learner could point at our own servers. Only public `http` and `https` addresses are opened, after every redirect too, with a limit on size and time.
- Every call to the outside has a time limit. Limits and the monthly budget are checked before an AI call, never after.
- Own AI keys are encrypted in the database and decrypted only at the moment of the call.

## Logs

One line per request: what was asked, the status, how long it took, and an id that ties together everything that happened in it. For AI calls, also the model, the tokens and the cost. What must never be logged is in [general.md](general.md), "Secrets and private data".

The route is logged as its pattern (`/api/lessons/:lessonId`), never the address itself. Of an unexpected error, only the name, message and stack are logged, because TypeORM's errors also carry the values of the query. Some put them in the message too, such as the one from `findOneOrFail`: use `findOne` and deal with the missing row.

## Tests

| Kind | Checks | Runs with |
|---|---|---|
| Rules | The plain functions: picking questions, streak, limits | Nothing else |
| Requests | A real request in, the answer and what was saved | A real PostgreSQL in Docker |
| AI checks | Good and bad AI answers, saved as files | A stand-in for the AI |

- Use a real database, not a fake one: most mistakes are in the queries. The tests have their own, `notebee_test`, emptied at the start of every run, so they never touch your lessons.
- Each test makes the data it needs and does not depend on another test.
- No test calls the real AI. Trying real lessons is a separate step, run by hand, because it costs money.

## Before a pull request

The tests need the database. From the root of the project:

```sh
docker compose up --detach --wait db
```

Then, from `backend/`, all of these pass:

```sh
npm run lint
npm run format:check
npm run typecheck
npm test
npm run build
```

GitHub runs the same checks when a pull request changes something the server depends on, and starts the server the way the README does ([checks.yml](../../.github/workflows/checks.yml)).

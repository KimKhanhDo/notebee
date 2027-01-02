# The server uses Fastify, Zod and TypeORM

[ADR 0010](0010-node-typescript-postgresql-backend.md) chose Node.js, TypeScript and PostgreSQL. Three packages do the work that every server needs:

- **Fastify** receives a request, calls the right code and sends the answer.
- **Zod** checks what comes in and leaves out what may not go out. One Zod schema gives both the check and the TypeScript type, so the two cannot drift apart.
- **TypeORM** talks to the database. Tables are written as TypeScript classes, and most queries need no SQL.

**Considered:**
- Express instead of Fastify: better known, but checking requests and answers has to be added by hand.
- Fastify's own checks instead of Zod: nothing to install, but the rules are longer to write, and TypeScript needs another package to understand them.
- Drizzle instead of TypeORM: its queries read like SQL, which is harder to look after for someone who does not write SQL every day.
- Prisma instead of TypeORM: TypeORM was found easier to look after.

**Consequences:**
- Changing TypeORM later means rewriting every repository, so nothing outside the repositories uses it, except the code that opens the connection and `/health`.
- The frontend keeps its own small checks and does not use Zod: its forms are short, and the server checks everything again.

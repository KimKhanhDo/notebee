import type { FastifyReply, FastifyRequest } from "fastify";
import type { DataSource } from "typeorm";
import { useSession } from "./accountService.ts";
import { readSessionCookie, setSessionCookie } from "./sessionCookie.ts";
import type { User } from "./user.ts";

declare module "fastify" {
  interface FastifyRequest {
    user: User; // set by requireUser only
  }
}

/** An `onRequest` hook for the routes that only a signed-in user may use. */
export function requireUser(database: DataSource) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    const token = readSessionCookie(request);
    const user = token ? await useSession(database, token) : null;
    if (!token || !user) {
      return reply.code(401).send({ code: "NOT_SIGNED_IN", message: "Please sign in." });
    }

    request.user = user;
    setSessionCookie(reply, token);
  };
}

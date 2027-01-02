import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import type { DataSource } from "typeorm";
import { z } from "zod";
import { API_ERROR } from "../../errors.ts";
import { signIn, signOut } from "./accountService.ts";
import type { GoogleClient } from "./google.ts";
import { requireUser } from "./requireUser.ts";
import { clearSessionCookie, readSessionCookie, setSessionCookie } from "./sessionCookie.ts";

const SIGN_IN_REQUEST = z.object({ code: z.string().min(1).max(256) });
const SIGNED_IN_PERSON = z.object({ id: z.string(), name: z.string(), firstName: z.string(), email: z.string() });

export function addAccountRoutes(app: FastifyInstance, database: DataSource, google: GoogleClient): void {
  const routes = app.withTypeProvider<ZodTypeProvider>();

  routes.post(
    "/api/auth/sign-in",
    { schema: { body: SIGN_IN_REQUEST, response: { 200: SIGNED_IN_PERSON, 401: API_ERROR } } },
    async (request, reply) => {
      const signedIn = await signIn(database, google, request.body.code);
      if (!signedIn) {
        const message = "Google did not accept the sign-in. Please try again.";
        return reply.code(401).send({ code: "GOOGLE_SIGN_IN_FAILED", message });
      }

      setSessionCookie(reply, signedIn.token);
      return signedIn.user;
    },
  );

  routes.post("/api/auth/sign-out", { schema: { response: { 204: z.null() } } }, async (request, reply) => {
    const token = readSessionCookie(request);
    if (token) await signOut(database, token);

    clearSessionCookie(reply);
    return reply.code(204).send(null);
  });

  routes.get(
    "/api/me",
    { onRequest: requireUser(database), schema: { response: { 200: SIGNED_IN_PERSON, 401: API_ERROR } } },
    async (request) => request.user,
  );
}

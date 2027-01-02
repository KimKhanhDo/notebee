import type { FastifyReply, FastifyRequest } from "fastify";
import { SESSION_SECONDS } from "./session.ts";

const NAME = "session";
const ATTRIBUTES = { path: "/", httpOnly: true, secure: true, sameSite: "lax" } as const;

export function readSessionCookie(request: FastifyRequest): string | undefined {
  return request.cookies[NAME];
}

export function setSessionCookie(reply: FastifyReply, token: string): void {
  reply.setCookie(NAME, token, { ...ATTRIBUTES, maxAge: SESSION_SECONDS });
}

export function clearSessionCookie(reply: FastifyReply): void {
  reply.clearCookie(NAME, ATTRIBUTES);
}

import type { FastifyError, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import type { Log } from "./logging.ts";

export const API_ERROR = z.object({ code: z.string(), message: z.string() });

export function errorHandler(log: Log) {
  return (error: FastifyError, request: FastifyRequest, reply: FastifyReply) => {
    const status = error.statusCode ?? 500;

    if (status >= 400 && status < 500) {
      // Only a schema's message is safe to pass on: others can repeat the address.
      const message = error.validation ? error.message : "The request could not be understood.";
      return reply.code(400).send({ code: "INVALID_REQUEST", message });
    }

    log.error(request, error);
    return reply.code(500).send({ code: "SERVER_ERROR", message: "Something went wrong. Please try again." });
  };
}

export function answerNotFound(_request: FastifyRequest, reply: FastifyReply) {
  return reply.code(404).send({ code: "NOT_FOUND", message: "There is nothing at this address." });
}

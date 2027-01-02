import type { FastifyReply, FastifyRequest } from "fastify";

export type LogStream = { write(line: string): void };

export type Log = ReturnType<typeof createLog>;

// Only these fields: an address, and the other values on an error, can hold what a person typed.
export function createLog(stream: LogStream) {
  const write = (entry: object) => stream.write(`${JSON.stringify(entry)}\n`);

  return {
    request(request: FastifyRequest, reply: FastifyReply): void {
      write({
        reqId: request.id,
        method: request.method,
        route: request.routeOptions.url,
        status: reply.statusCode,
        ms: Math.round(reply.elapsedTime),
      });
    },
    error(request: FastifyRequest, { name, message, stack }: Error): void {
      write({ reqId: request.id, error: { name, message, stack } });
    },
  };
}

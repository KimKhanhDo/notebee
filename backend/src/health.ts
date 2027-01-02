import type { FastifyInstance } from "fastify";
import type { DataSource } from "typeorm";
import { z } from "zod";

const OK = z.object({ status: z.literal("ok") });

export function addHealthRoute(app: FastifyInstance, database: DataSource): void {
  app.get("/health", { schema: { response: { 200: OK } } }, async () => {
    await database.query("SELECT 1");
    return { status: "ok" };
  });
}

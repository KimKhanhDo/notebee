import type { FastifyInstance } from "fastify";
import type { DataSource } from "typeorm";

export function addHealthRoute(app: FastifyInstance, database: DataSource): void {
  app.get("/health", async () => {
    await database.query("SELECT 1");
    return { status: "ok" };
  });
}

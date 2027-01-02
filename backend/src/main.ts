import { buildApp } from "./app.ts";
import { readConfig } from "./config.ts";
import { createDatabase } from "./database.ts";

const { databaseUrl, port, google, apiDocs } = readConfig(process.env);
const database = createDatabase(databaseUrl);
await database.initialize();
await database.runMigrations();

const app = buildApp({ database, google, apiDocs });
await app.listen({ host: "0.0.0.0", port });

async function stop(): Promise<void> {
  await app.close();
  await database.destroy();
}

process.once("SIGTERM", () => void stop());
process.once("SIGINT", () => void stop());

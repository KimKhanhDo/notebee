import { buildApp } from "./app.ts";
import { readConfig } from "./config.ts";
import { createDatabase } from "./database.ts";

const { databaseUrl, port } = readConfig(process.env);
const database = createDatabase(databaseUrl);
await database.initialize();

const app = buildApp({ database });
await app.listen({ host: "0.0.0.0", port });

async function stop(): Promise<void> {
  await app.close();
  await database.destroy();
}

process.once("SIGTERM", () => void stop());
process.once("SIGINT", () => void stop());

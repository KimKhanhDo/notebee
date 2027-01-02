import { createDatabase } from "./src/database.ts";
import { TEST_DATABASE } from "./vitest.config.ts";

async function createTestDatabaseWhenMissing(): Promise<void> {
  const address = new URL(TEST_DATABASE);
  const name = address.pathname.slice(1);
  address.pathname = "/postgres"; // the database every PostgreSQL has

  const server = createDatabase(address.href);
  await server.initialize();
  const found = await server.query<object[]>("SELECT 1 FROM pg_database WHERE datname = $1", [name]);
  // A name cannot be a parameter; this one is our own constant.
  if (found.length === 0) await server.query(`CREATE DATABASE ${name}`);
  await server.destroy();
}

export default async function setUp(): Promise<void> {
  await createTestDatabaseWhenMissing();

  const database = createDatabase(TEST_DATABASE);
  await database.initialize();
  await database.dropDatabase();
  await database.runMigrations();
  await database.destroy();
}

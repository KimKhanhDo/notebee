import { z } from "zod";

const environment = z.object({
  DATABASE_URL: z.string(),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
});

export function readConfig(env: NodeJS.ProcessEnv): { databaseUrl: string; port: number } {
  const filled = Object.fromEntries(Object.entries(env).filter(([, value]) => value !== ""));
  const { DATABASE_URL, PORT } = environment.parse(filled);
  return { databaseUrl: DATABASE_URL, port: PORT };
}

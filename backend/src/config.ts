import { z } from "zod";
import type { GoogleClient } from "./features/account/google.ts";

const environment = z.object({
  DATABASE_URL: z.string(),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  // Empty is allowed, so that the server starts without a Google client, as it does on GitHub.
  GOOGLE_CLIENT_ID: z.string().default(""),
  GOOGLE_CLIENT_SECRET: z.string().default(""),
  API_DOCS: z.string().optional(),
});

type Config = { databaseUrl: string; port: number; google: GoogleClient; apiDocs: boolean };

export function readConfig(env: NodeJS.ProcessEnv): Config {
  const filled = Object.fromEntries(Object.entries(env).filter(([, value]) => value !== ""));
  const { DATABASE_URL, PORT, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, API_DOCS } = environment.parse(filled);
  return {
    databaseUrl: DATABASE_URL,
    port: PORT,
    google: { clientId: GOOGLE_CLIENT_ID, clientSecret: GOOGLE_CLIENT_SECRET },
    apiDocs: API_DOCS === "true",
  };
}

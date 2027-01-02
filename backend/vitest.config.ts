import { defineConfig } from "vitest/config";

// The database of compose.yaml.
const LOCAL_DATABASE = "postgres://notebee:notebee@127.0.0.1:5433/notebee";

export default defineConfig({
  test: {
    env: { DATABASE_URL: process.env.DATABASE_URL ?? LOCAL_DATABASE },
  },
});

import { defineConfig } from "vitest/config";

// A database of their own in the PostgreSQL of compose.yaml, emptied before every run.
export const TEST_DATABASE = "postgres://notebee:notebee@127.0.0.1:5433/notebee_test";

export default defineConfig({
  test: {
    env: { DATABASE_URL: TEST_DATABASE },
    globalSetup: "./vitest.global-setup.ts",
  },
});

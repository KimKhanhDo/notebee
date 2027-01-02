import { describe, expect, it } from "vitest";
import { readConfig } from "./config.ts";

const DATABASE_URL = "postgres://notebee:notebee@127.0.0.1:5433/notebee";

describe("readConfig", () => {
  it("refuses a missing or empty DATABASE_URL, naming it", () => {
    expect(() => readConfig({})).toThrow("DATABASE_URL");
    expect(() => readConfig({ DATABASE_URL: "" })).toThrow("DATABASE_URL");
  });

  it("takes the port from PORT, and 3000 when it is missing or empty", () => {
    expect(readConfig({ DATABASE_URL, PORT: "4000" })).toEqual({
      databaseUrl: DATABASE_URL,
      port: 4000,
      google: { clientId: "", clientSecret: "" },
      apiDocs: false,
    });
    expect(readConfig({ DATABASE_URL }).port).toBe(3000);
    expect(readConfig({ DATABASE_URL, PORT: "" }).port).toBe(3000);
  });

  it("takes the Google client from GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET", () => {
    const env = { DATABASE_URL, GOOGLE_CLIENT_ID: "an-id", GOOGLE_CLIENT_SECRET: "a-secret" };

    expect(readConfig(env).google).toEqual({ clientId: "an-id", clientSecret: "a-secret" });
  });

  it("turns the API docs on only when API_DOCS is true", () => {
    expect(readConfig({ DATABASE_URL, API_DOCS: "true" }).apiDocs).toBe(true);
    expect(readConfig({ DATABASE_URL, API_DOCS: "false" }).apiDocs).toBe(false);
  });

  it("refuses a PORT that is not a number, naming it without its value", () => {
    const env = { DATABASE_URL, PORT: "typed-by-mistake" };

    expect(() => readConfig(env)).toThrow("PORT");
    expect(() => readConfig(env)).not.toThrow("typed-by-mistake");
  });
});

// What a caller gets when an answer is not what was hoped for. Errors with a JSON message, empty
// answers, PDF upload and Cancel are covered through the screens and the mock API.
import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HTTP_STATUS } from "../constants/http";
import { startMockServer } from "../test/server";
import { api } from "./client";
import { ApiError } from "./http";

const server = startMockServer("http://localhost");
const ME = "http://localhost/api/me";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("a request that goes wrong", () => {
  it("gives the status and its text when the error page is not JSON", async () => {
    server.use(
      http.get(
        ME,
        () =>
          new HttpResponse("<h1>Down for maintenance</h1>", {
            status: HTTP_STATUS.SERVICE_UNAVAILABLE,
            statusText: "Service Unavailable",
            headers: { "Content-Type": "text/html" },
          }),
      ),
    );
    const error: unknown = await api.me().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: HTTP_STATUS.SERVICE_UNAVAILABLE, message: "Service Unavailable" });
  });

  it("fails when a successful answer is not JSON, instead of handing back the text", async () => {
    server.use(http.get(ME, () => HttpResponse.html("<!doctype html><title>Notebee</title>")));
    await expect(api.me()).rejects.toBeInstanceOf(Error);
  });

  it("passes on the browser's own error when there is no answer at all (S7-AC4)", async () => {
    // HttpResponse.error() would hide the browser's error, so fetch itself fails here, as it does offline.
    vi.stubGlobal("fetch", () => Promise.reject(new TypeError("Failed to fetch")));
    const error: unknown = await api.me().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(Error);
    expect(error).not.toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ message: "Failed to fetch" });
  });
});

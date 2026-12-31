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

  it("keeps the code of an error it knows, and none for an unknown code or a page without JSON", async () => {
    const codeOf = async (response: Response) => {
      server.use(http.get(ME, () => response));
      const error: unknown = await api.me().catch((e: unknown) => e);
      if (!(error instanceof ApiError)) throw new Error("expected an ApiError");
      return error.code;
    };
    const refused = { status: HTTP_STATUS.BAD_REQUEST };
    expect(await codeOf(HttpResponse.json({ code: "NOT_FOUND", message: "Gone" }, refused))).toBe("NOT_FOUND");
    expect(await codeOf(HttpResponse.json({ code: "SOMETHING_NEW", message: "No" }, refused))).toBeUndefined();
    expect(await codeOf(new HttpResponse("<h1>Down</h1>", refused))).toBeUndefined();
  });

  it("fails when a successful answer is not JSON, instead of handing back the text", async () => {
    server.use(http.get(ME, () => HttpResponse.html("<!doctype html><title>Notebee</title>")));
    await expect(api.me()).rejects.toBeInstanceOf(Error);
  });

  it("passes on the browser's own error when there is no answer at all (S7-AC4)", async () => {
    // HttpResponse.error() would hide the browser's own error.
    vi.stubGlobal("fetch", () => Promise.reject(new TypeError("Failed to fetch")));
    const error: unknown = await api.me().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(Error);
    expect(error).not.toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ message: "Failed to fetch" });
  });
});

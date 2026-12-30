// The only file that uses axios. A caller gets the body of the answer, an ApiError when the server
// answered with an error, or the browser's own error when there was no answer at all.
import { create, isAxiosError, type AxiosRequestConfig } from "axios";
import { HTTP_STATUS } from "../constants/http";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

// No timeout: making notes can take long.
const client = create({
  // The default (XHR) would go around mocks/cancel.ts, which wraps fetch.
  adapter: "fetch",
  transformResponse: parseBody,
});

// Parsed here because axios hands back the raw text of a body that is not JSON.
function parseBody(text: string, _headers: unknown, status = 0): unknown {
  if (status === HTTP_STATUS.NO_CONTENT) return undefined;
  try {
    return JSON.parse(text);
  } catch (error) {
    if (status >= HTTP_STATUS.BAD_REQUEST) return undefined; // not every error page is JSON
    throw error;
  }
}

// Base URL is empty in the browser (same origin); tests pass an absolute one.
export function setApiBaseUrl(url: string) {
  client.defaults.baseURL = url;
}

async function send<T>(config: AxiosRequestConfig): Promise<T> {
  try {
    // The answers follow the contract (docs/openapi.yaml); they are not checked one by one here.
    return (await client.request<T>(config)).data;
  } catch (error) {
    throw toCallerError(error);
  }
}

function toCallerError(error: unknown): unknown {
  if (!isAxiosError(error)) return error;
  const { response, cause } = error;
  if (response) return new ApiError(response.status, messageIn(response.data) ?? response.statusText);
  return cause instanceof Error ? cause : error; // no answer: screens show the browser's message
}

function messageIn(body: unknown): string | undefined {
  if (typeof body !== "object" || body === null || !("message" in body)) return undefined;
  return typeof body.message === "string" ? body.message : undefined;
}

export const http = {
  get: <T>(url: string, params?: URLSearchParams) => send<T>({ method: "get", url, params }),
  // A FormData body needs no header of ours: the browser writes it, with the boundary.
  post: <T>(url: string, data?: unknown, signal?: AbortSignal) => send<T>({ method: "post", url, data, signal }),
  patch: <T>(url: string, data: unknown) => send<T>({ method: "patch", url, data }),
  delete: <T>(url: string) => send<T>({ method: "delete", url }),
};

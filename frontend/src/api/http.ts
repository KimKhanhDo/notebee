import { create, isAxiosError, type AxiosRequestConfig } from "axios";
import { ERROR_CODES } from "../constants/errorCodes";
import { HTTP_STATUS } from "../constants/http";
import type { ErrorCode } from "../types";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public code?: ErrorCode,
  ) {
    super(message);
  }
}

// No timeout: making notes can take long.
const client = create({
  // XHR, the default, would go around mocks/cancel.ts, which wraps fetch.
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

// Tests pass an absolute URL: Node has no origin.
export function setApiBaseUrl(url: string) {
  client.defaults.baseURL = url;
}

async function send<T>(config: AxiosRequestConfig): Promise<T> {
  try {
    // Not checked field by field: the answers follow docs/openapi.yaml.
    return (await client.request<T>(config)).data;
  } catch (error) {
    throw toCallerError(error);
  }
}

function toCallerError(error: unknown): unknown {
  if (!isAxiosError(error)) return error;
  const { response, cause } = error;
  if (response) {
    const message = messageIn(response.data) ?? response.statusText;
    return new ApiError(response.status, message, codeIn(response.data));
  }
  return cause instanceof Error ? cause : error; // no answer: screens show the browser's own message
}

function messageIn(body: unknown): string | undefined {
  if (typeof body !== "object" || body === null || !("message" in body)) return undefined;
  return typeof body.message === "string" ? body.message : undefined;
}

function codeIn(body: unknown): ErrorCode | undefined {
  if (typeof body !== "object" || body === null || !("code" in body)) return undefined;
  return ERROR_CODES.find((code) => code === body.code);
}

export const http = {
  get: <T>(url: string, params?: URLSearchParams) => send<T>({ method: "get", url, params }),
  // A FormData body needs no header of ours: the browser writes it, with the boundary.
  post: <T>(url: string, data?: unknown, signal?: AbortSignal, params?: URLSearchParams) =>
    send<T>({ method: "post", url, data, signal, params }),
  put: <T>(url: string, data?: unknown) => send<T>({ method: "put", url, data }),
  patch: <T>(url: string, data: unknown) => send<T>({ method: "patch", url, data }),
  delete: <T>(url: string) => send<T>({ method: "delete", url }),
};

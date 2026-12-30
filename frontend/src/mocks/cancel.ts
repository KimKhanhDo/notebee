// In the browser, MSW hands a handler a copy of the request whose signal never aborts, so the
// handler cannot see "Cancel". The aborted requests are noted here instead.

const HEADER = "x-mock-request";
const cancelled = new Set<string>();
let next = 0;

export function trackCancels() {
  const fetch = globalThis.fetch.bind(globalThis);
  globalThis.fetch = (input, init) => {
    const signal = init?.signal ?? (input instanceof Request ? input.signal : undefined);
    if (!signal) return fetch(input, init);
    const id = String(++next);
    const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined));
    headers.set(HEADER, id);
    signal.addEventListener("abort", () => cancelled.add(id), { once: true });
    return fetch(input, { ...init, headers });
  };
}

export function wasCancelled(request: Request) {
  if (request.signal.aborted) return true;
  const id = request.headers.get(HEADER);
  return id !== null && cancelled.has(id);
}

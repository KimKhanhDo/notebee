// In the browser, MSW hands the handlers a copy of each request whose signal never aborts, so a
// handler cannot see "Cancel" on the S2 waiting screen (in Node tests it can). `trackCancels` wraps
// fetch to number every request that has a signal and to note the ones aborted; `wasCancelled`
// lets a handler ask, like the backend checks that the client is still connected before saving.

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

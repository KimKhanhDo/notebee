import { afterEach, describe, expect, it } from "vitest";
import { trackCancels, wasCancelled } from "./cancel";

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

// Stands in for the browser: the handler gets a copy of the request without its signal.
function copySentRequests() {
  const sent: Request[] = [];
  globalThis.fetch = async (input, init) => {
    // `signal: null`, or a copy made from a Request would follow its signal.
    sent.push(new Request(input, { method: init?.method, headers: init?.headers, signal: null }));
    return new Response("{}");
  };
  return sent;
}

describe("wasCancelled", () => {
  it("knows a request was cancelled even when the copy the handler gets has no signal", async () => {
    const sent = copySentRequests();
    trackCancels();
    const stop = new AbortController();
    await fetch("http://localhost/api/lessons", { method: "POST", signal: stop.signal });
    expect(wasCancelled(sent[0])).toBe(false);
    stop.abort();
    expect(wasCancelled(sent[0])).toBe(true);
  });

  it("tells two requests apart: cancelling one does not cancel the other", async () => {
    const sent = copySentRequests();
    trackCancels();
    const first = new AbortController();
    await fetch("http://localhost/api/lessons", { method: "POST", signal: first.signal });
    await fetch("http://localhost/api/lessons", { method: "POST", signal: new AbortController().signal });
    first.abort();
    expect(wasCancelled(sent[0])).toBe(true);
    expect(wasCancelled(sent[1])).toBe(false);
  });

  it("keeps the headers and the Cancel of a Request object, which is how axios calls fetch", async () => {
    const sent = copySentRequests();
    trackCancels();
    const stop = new AbortController();
    await fetch(
      new Request("http://localhost/api/lessons", {
        method: "POST",
        headers: { "content-type": "application/json" },
        signal: stop.signal,
      }),
    );
    expect(sent[0].headers.get("content-type")).toBe("application/json");
    stop.abort();
    expect(wasCancelled(sent[0])).toBe(true);
  });

  it("sees a request aborted in Node, where the handler gets the signal itself", () => {
    const stop = new AbortController();
    stop.abort();
    expect(wasCancelled(new Request("http://localhost/api/lessons", { signal: stop.signal }))).toBe(true);
  });
});

import { describe, expect, it } from "vitest";
import { youtubeEmbedUrl } from "./youtube";

describe("youtubeEmbedUrl", () => {
  it.each([
    "https://www.youtube.com/watch?v=abc123&t=10",
    "https://youtu.be/abc123?si=x",
    "https://m.youtube.com/watch?v=abc123",
    "https://www.youtube.com/embed/abc123",
    "https://www.youtube.com/shorts/abc123",
  ])("finds the video id in %s", (url) => {
    expect(youtubeEmbedUrl(url)).toBe("https://www.youtube.com/embed/abc123");
  });

  it("gives undefined for other links", () => {
    expect(youtubeEmbedUrl("https://example.com/watch?v=abc")).toBeUndefined();
    expect(youtubeEmbedUrl("https://www.youtube.com/@bbclearningenglish")).toBeUndefined();
    expect(youtubeEmbedUrl("not a url")).toBeUndefined();
  });
});

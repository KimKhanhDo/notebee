import { describe, expect, it } from "vitest";
import { playerSource } from "./playerSource";

describe("playerSource", () => {
  it("plays audio in an audio element and YouTube in an embed, else falls back to a link", () => {
    expect(playerSource({ type: "AUDIO", url: "https://x.test/a.mp3" })).toEqual({
      kind: "audio",
      src: "https://x.test/a.mp3",
    });
    expect(playerSource({ type: "YOUTUBE", url: "https://youtu.be/abc" })).toEqual({
      kind: "youtube",
      src: "https://www.youtube.com/embed/abc",
    });
    expect(playerSource({ type: "YOUTUBE", url: "https://example.com" })).toEqual({
      kind: "link",
      href: "https://example.com",
    });
  });
});

import { describe, expect, it } from "vitest";
import { sourceDisplay } from "./sourceDisplay";

describe("sourceDisplay", () => {
  it("shows a link by its host name and a name as text", () => {
    expect(sourceDisplay("https://www.bbclearningenglish.com/x")).toEqual({
      text: "bbclearningenglish.com",
      href: "https://www.bbclearningenglish.com/x",
    });
    expect(sourceDisplay("BBC Learning English")).toEqual({ text: "BBC Learning English" });
  });

  const PAGE = "https://www.example.com/episodes/12";

  it("always leads to the lesson's own link, under the source's name when it is one (S3-AC31)", () => {
    expect(sourceDisplay("BBC Learning English", PAGE)).toEqual({ text: "BBC Learning English", href: PAGE });
    expect(sourceDisplay("https://www.other.org/home", PAGE)).toEqual({ text: "example.com", href: PAGE });
    expect(sourceDisplay(undefined, PAGE)).toEqual({ text: "example.com", href: PAGE });
  });

  it("shows nothing when there is no source and no link", () => {
    expect(sourceDisplay(undefined, undefined)).toBeUndefined();
  });
});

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
});

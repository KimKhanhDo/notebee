import { describe, expect, it } from "vitest";
import { parseChoice, resolveTheme } from "./theme";

describe("parseChoice", () => {
  it("keeps a known choice", () => {
    expect(parseChoice("light")).toBe("light");
    expect(parseChoice("dark")).toBe("dark");
    expect(parseChoice("device")).toBe("device");
  });

  it("means Same as device when nothing or something unknown is stored", () => {
    expect(parseChoice(null)).toBe("device");
    expect(parseChoice(undefined)).toBe("device");
    expect(parseChoice("blue")).toBe("device");
  });
});

describe("resolveTheme", () => {
  it("follows a fixed choice whatever the device says", () => {
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
  });

  it("follows the device for Same as device", () => {
    expect(resolveTheme("device", true)).toBe("dark");
    expect(resolveTheme("device", false)).toBe("light");
  });
});

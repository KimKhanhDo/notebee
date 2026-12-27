// Where S7 sends the person after signing in (screens.md, S7-AC1).
import { describe, expect, it } from "vitest";
import { afterSignIn, signInUrl } from "./next";

describe("signInUrl", () => {
  it("remembers the page that was opened", () => {
    expect(signInUrl({ pathname: "/lessons/les_001", search: "" })).toBe("/sign-in?next=%2Flessons%2Fles_001");
    expect(signInUrl({ pathname: "/lessons", search: "?level=EASY" })).toBe("/sign-in?next=%2Flessons%3Flevel%3DEASY");
    expect(signInUrl({ pathname: "/lessons/les_001", search: "", hash: "#vocab" })).toBe(
      "/sign-in?next=%2Flessons%2Fles_001%23vocab",
    );
  });

  it("remembers nothing for the home page", () => {
    expect(signInUrl({ pathname: "/", search: "" })).toBe("/sign-in");
  });
});

describe("afterSignIn", () => {
  it("goes to the page that was opened", () => {
    expect(afterSignIn("/lessons/les_001")).toBe("/lessons/les_001");
    expect(afterSignIn("/lessons?level=EASY")).toBe("/lessons?level=EASY");
  });

  it("goes to the dashboard when no page was opened", () => {
    expect(afterSignIn(null)).toBe("/");
    expect(afterSignIn("")).toBe("/");
  });

  it("never leaves the app, nor goes back to S7", () => {
    expect(afterSignIn("https://evil.example")).toBe("/");
    expect(afterSignIn("//evil.example")).toBe("/");
    expect(afterSignIn("/\\evil.example")).toBe("/");
    expect(afterSignIn("lessons")).toBe("/");
    expect(afterSignIn("/sign-in")).toBe("/");
    expect(afterSignIn("/sign-in?next=%2F")).toBe("/");
  });
});

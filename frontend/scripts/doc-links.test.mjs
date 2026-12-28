import { describe, expect, it } from "vitest";
import { findBrokenLinks } from "./doc-links.mjs";

// A made-up repository. Paths are from its root; a folder may be asked for with or without its last "/".
const THERE = new Set([
  "README.md",
  "docs",
  "docs/product.md",
  "docs/screens.md",
  "docs/adr",
  "docs/adr/0001-ai.md",
  "docs/images",
  "docs/images/parts.svg",
  "docs/standards",
  "docs/standards/general.md",
]);
const exists = (path) => THERE.has(path.replace(/\/$/, ""));

// The broken links of one doc.
const check = (text, path = "docs/product.md") => findBrokenLinks([{ path, text }], exists);
const links = (text, path) => check(text, path).map((broken) => broken.link);

describe("findBrokenLinks", () => {
  it("reports a link to a file that is not there, with its file, line and link", () => {
    const text = "# Product\n\nSee [the plan](plan.md) first.\n";
    expect(check(text)).toEqual([{ path: "docs/product.md", line: 3, link: "plan.md" }]);
  });

  it("reports the broken links of every file, in the order they are found", () => {
    const files = [
      { path: "docs/screens.md", text: "[b](b.md)\n\n[a](a.md)" },
      { path: "README.md", text: "[c](c.md)" },
    ];
    expect(findBrokenLinks(files, exists)).toEqual([
      { path: "docs/screens.md", line: 1, link: "b.md" },
      { path: "docs/screens.md", line: 3, link: "a.md" },
      { path: "README.md", line: 1, link: "c.md" },
    ]);
  });

  it("follows a link from the folder of the doc it is in", () => {
    // docs/screens.md is there, but not from the root.
    expect(links("[screens](screens.md)", "docs/product.md")).toEqual([]);
    expect(links("[screens](screens.md)", "README.md")).toEqual(["screens.md"]);
    expect(links("[screens](docs/screens.md)", "README.md")).toEqual([]);
    expect(links("[screens](docs/screens.md)", "docs/product.md")).toEqual(["docs/screens.md"]);
  });

  it("follows ../ and ./ in a link", () => {
    const text = "[a](../product.md) [b](../../README.md) [c](./general.md) [d](../adr/0001-ai.md)";
    expect(links(text, "docs/standards/general.md")).toEqual([]);
    expect(links("[e](../README.md)", "docs/standards/general.md")).toEqual(["../README.md"]);
  });

  it("does not report a link to a folder that is there", () => {
    expect(links("[decisions](adr/) and [again](adr) and [up](../docs/adr/)")).toEqual([]);
    expect(links("[gone](decisions/)")).toEqual(["decisions/"]);
  });

  it("does not report websites, mail addresses or a heading on the same page", () => {
    const text = [
      "[a](https://www.conventionalcommits.org)",
      "[b](http://localhost:5173/lessons)",
      "[c](mailto:someone@example.com)",
      "[d](#code)",
      "[e](gone.md)",
    ].join("\n");
    expect(check(text)).toEqual([{ path: "docs/product.md", line: 5, link: "gone.md" }]);
  });

  it("checks only the file of a link with a heading, and reports the link as written", () => {
    expect(links("[a](screens.md#look-and-feel)")).toEqual([]);
    expect(links("[b](gone.md#look-and-feel)")).toEqual(["gone.md#look-and-feel"]);
  });

  it("checks pictures like links", () => {
    expect(links("![The parts](images/parts.svg)")).toEqual([]);
    expect(links("![The parts](images/gone.svg)")).toEqual(["images/gone.svg"]);
  });

  it("does not report links inside code blocks, and counts their lines", () => {
    const text = [
      "```md",
      "[a](example-a.md)",
      "```",
      "- In a list:",
      "  ```",
      "  [b](example-b.md)",
      "  ```",
      "~~~",
      "[c](example-c.md)",
      "~~~",
      "[d](gone.md)",
    ].join("\n");
    expect(check(text)).toEqual([{ path: "docs/product.md", line: 11, link: "gone.md" }]);
  });

  it("does not end a code block at a shorter fence inside it", () => {
    const text = ["````md", "```", "[a](example.md)", "```", "````", "[b](gone.md)"].join("\n");
    expect(check(text)).toEqual([{ path: "docs/product.md", line: 6, link: "gone.md" }]);
  });

  it("does not report links inside inline code", () => {
    const text = "Write `[text](example-a.md)` or ``a ` and [text](example-b.md)``, not [this](gone.md).";
    expect(links(text)).toEqual(["gone.md"]);
  });

  it("checks a link whose text is inline code", () => {
    expect(links("See [`general.md`](standards/general.md) and [`checks.yml`](gone.yml).")).toEqual(["gone.yml"]);
  });

  it("reports two broken links on one line, both of them", () => {
    expect(check("Read [one](one.md) and [two](two.md).")).toEqual([
      { path: "docs/product.md", line: 1, link: "one.md" },
      { path: "docs/product.md", line: 1, link: "two.md" },
    ]);
  });

  it("gives the right line in a file with Windows line endings", () => {
    expect(check("# Title\r\n\r\n[a](gone.md)\r\n")).toEqual([{ path: "docs/product.md", line: 3, link: "gone.md" }]);
  });
});

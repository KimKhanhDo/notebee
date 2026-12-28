// Checks the links in every Markdown file that git tracks. Run: npm run check-doc-links
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join, posix } from "node:path";
import { fileURLToPath } from "node:url";
import { findBrokenLinks } from "./doc-links.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
// -z: names come as they are, not quoted when they hold unusual characters.
const tracked = execFileSync("git", ["ls-files", "-z"], { cwd: root, encoding: "utf8" }).split("\0").filter(Boolean);

// What is there is what git tracks, not what is on this disk, so that every computer gets the same answer.
const there = new Set(tracked);
for (const path of tracked) {
  // "." is the root itself, and the last folder of every path.
  for (let folder = posix.dirname(path); !there.has(folder); folder = posix.dirname(folder)) there.add(folder);
}

const files = tracked
  .filter((path) => path.endsWith(".md"))
  .map((path) => ({ path, text: readFileSync(join(root, path), "utf8") }));
const broken = findBrokenLinks(files, (path) => there.has(path.replace(/\/$/, "")));

for (const { path, line, link } of broken) console.log(`${path}:${line} ${link}`);
if (!broken.length) console.log("No broken links");
process.exit(broken.length ? 1 : 0);

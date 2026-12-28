// Finds the links between Markdown files that lead nowhere. It does not read the disk: see check-doc-links.mjs.
import { posix } from "node:path";

// The target of [text](target) or ![text](target), with or without a "title" after it.
const LINK = /\]\(\s*([^()\s]+)(?:\s+"[^"]*")?\s*\)/g;
// Three or more backticks or tildes, perhaps indented. A backtick in what follows makes it inline code instead.
const FENCE = /^\s*(`{3,}(?=[^`]*$)|~{3,})(.*)$/;
// Text between two equal runs of backticks, in one paragraph.
const INLINE_CODE = /(?<!`)(`+)(?!`)(?:(?!\n[ \t]*\n)[\s\S])+?(?<!`)\1(?!`)/g;
const ELSEWHERE = /^(https?:|mailto:|#)/;

// Empties the lines of code blocks and blanks inline code, keeping every line in its place.
function withoutCode(text) {
  let fence = null; // the run that opened the code block we are in
  const lines = text.split(/\r?\n/).map((line) => {
    const [, run, rest] = line.match(FENCE) ?? [];
    if (!fence) {
      fence = run ?? null;
      return run ? "" : line;
    }
    // Only a run of the same sign, at least as long and with nothing after it, ends the block.
    if (run?.startsWith(fence) && !rest.trim()) fence = null;
    return "";
  });
  return lines.join("\n").replace(INLINE_CODE, (code) => code.replace(/[^\n]/g, " "));
}

export function findBrokenLinks(files, exists) {
  return files.flatMap(({ path, text }) =>
    withoutCode(text)
      .split("\n")
      .flatMap((line, index) =>
        [...line.matchAll(LINK)]
          .map((match) => match[1])
          .filter((link) => !ELSEWHERE.test(link) && !exists(posix.join(posix.dirname(path), link.split("#")[0])))
          .map((link) => ({ path, line: index + 1, link })),
      ),
  );
}

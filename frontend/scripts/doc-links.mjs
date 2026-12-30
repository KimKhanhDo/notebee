import { posix } from "node:path";

// [text](target), with or without a "title".
const LINK = /\]\(\s*([^()\s]+)(?:\s+"[^"]*")?\s*\)/g;
// A backtick after the run makes it inline code, not a code block.
const FENCE = /^\s*(`{3,}(?=[^`]*$)|~{3,})(.*)$/;
// Text between two equal runs of backticks, in one paragraph.
const INLINE_CODE = /(?<!`)(`+)(?!`)(?:(?!\n[ \t]*\n)[\s\S])+?(?<!`)\1(?!`)/g;
const ELSEWHERE = /^(https?:|mailto:|#)/;

// Keeps every line in its place, so line numbers stay right.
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

import { escapeRegExp } from "../../lib/escapeRegExp";
import type { TextPart } from "../../lib/parseBold";

export function boldTerms(text: string, terms: string[]): TextPart[] {
  const found: { start: number; end: number }[] = [];
  for (const term of terms) {
    if (!term.trim()) continue;
    for (const m of text.matchAll(termPattern(term))) found.push({ start: m.index, end: m.index + m[0].length });
  }
  // Earliest first, the longer one first when two start together; overlaps are skipped.
  found.sort((a, b) => a.start - b.start || b.end - a.end);
  const parts: TextPart[] = [];
  let at = 0;
  for (const { start, end } of found) {
    if (start < at) continue;
    if (start > at) parts.push({ text: text.slice(at, start), bold: false });
    parts.push({ text: text.slice(start, end), bold: true });
    at = end;
  }
  if (at < text.length) parts.push({ text: text.slice(at), bold: false });
  return parts;
}

// The term as a whole word or phrase, any case, each word in any of its regular forms.
function termPattern(term: string): RegExp {
  const words = term
    .trim()
    .split(/\s+/)
    .map((w) => `(?:${regularForms(w.toLowerCase()).map(escapeRegExp).join("|")})`);
  return new RegExp(`(?<![A-Za-z])${words.join("\\s+")}(?![A-Za-z])`, "gi");
}

// look: looks, looked, looking. organise: organised, organising. carry: carries, carried. stop: stopped, stopping.
function regularForms(w: string): string[] {
  const forms = [w, `${w}s`, `${w}ed`, `${w}ing`];
  if (/(s|x|z|ch|sh|o)$/.test(w)) forms.push(`${w}es`);
  if (w.endsWith("e")) forms.push(`${w}d`, `${w.slice(0, -1)}ing`);
  if (/[^aeiou]y$/.test(w)) forms.push(`${w.slice(0, -1)}ies`, `${w.slice(0, -1)}ied`);
  if (/[^aeiou][aeiou][b-df-hj-np-tvz]$/.test(w)) forms.push(`${w}${w.at(-1)}ed`, `${w}${w.at(-1)}ing`);
  return forms.sort((a, b) => b.length - a.length); // longest first, so "looking" wins over "look"
}

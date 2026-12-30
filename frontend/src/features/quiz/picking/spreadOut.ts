import { mustExist } from "../../../lib/mustExist";
import type { Question } from "../../../types";
import { shuffle } from "./shuffle";

// Questions about the same word stand at least this far apart when the words allow it, so the
// answer to one is not in view above the other (screens.md, "How questions are picked").
const GAP = 3;

// Random order that keeps questions about the same word at least GAP apart; when the words are too
// few for that, at least not next to each other, when that is possible.
export function spreadOut(questions: Question[], random: () => number): Question[] {
  return spreadApart(questions, random) ?? spreadNotNextTo(questions, random);
}

// At each step, a random question among those whose word was not placed in the last GAP - 1 places,
// in proportion to how many each word has left, but only one after which the rest can still be laid
// out GAP apart. Laying out the rest greedily (the word with most left first) succeeds whenever any
// layout does, so it tells which choices keep the rule. Undefined when no layout keeps it.
function spreadApart(questions: Question[], random: () => number): Question[] | undefined {
  const left = new Map<string, Question[]>();
  for (const q of shuffle([...questions], random)) left.set(q.vocabId, [...(left.get(q.vocabId) ?? []), q]);
  const counts = () => new Map([...left].map(([w, qs]) => [w, qs.length]));
  const placed: string[] = [];
  if (!greedyFits(counts(), placed)) return undefined;

  const out: Question[] = [];
  while (out.length < questions.length) {
    const recent = new Set(placed.slice(-(GAP - 1)));
    let options = [...left.keys()].filter((w) => !recent.has(w));
    let found: string | undefined;
    while (options.length && !found) {
      const pick = pickWeighted(options, left, random);
      const after = counts();
      after.set(pick, mustExist(after.get(pick)) - 1);
      if (greedyFits(after, [...placed, pick])) found = pick;
      else options = options.filter((w) => w !== pick);
    }
    const word = mustExist(found); // the greedy choice always fits, so a word is found
    const list = mustExist(left.get(word));
    out.push(mustExist(list.pop()));
    if (list.length === 0) left.delete(word);
    placed.push(word);
  }
  return out;
}

// Whether the words still to place (how many each has left) can follow `placed` GAP apart, laid out
// greedily: at each place, of the words not in the last GAP - 1 places, the one with most left;
// on a tie, the one placed longest ago.
function greedyFits(counts: Map<string, number>, placed: string[]): boolean {
  const left = new Map([...counts].filter(([, n]) => n > 0));
  const order = [...placed];
  const lastAt = (w: string) => order.lastIndexOf(w);
  while (left.size) {
    const recent = new Set(order.slice(-(GAP - 1)));
    const free = [...left].filter(([w]) => !recent.has(w));
    if (!free.length) return false;
    const [word, count] = free.reduce((a, b) =>
      b[1] > a[1] || (b[1] === a[1] && lastAt(b[0]) < lastAt(a[0])) ? b : a,
    );
    order.push(word);
    if (count === 1) left.delete(word);
    else left.set(word, count - 1);
  }
  return true;
}

// Random order with no two questions about the same word next to each other, when that is possible.
// At each step: if one word holds more than half of what is left, it must go now; otherwise pick a
// random question whose word differs from the one just placed.
function spreadNotNextTo(questions: Question[], random: () => number): Question[] {
  const left = new Map<string, Question[]>();
  for (const q of shuffle([...questions], random)) left.set(q.vocabId, [...(left.get(q.vocabId) ?? []), q]);

  const out: Question[] = [];
  let prev: string | undefined;
  for (let remaining = questions.length; remaining > 0; remaining--) {
    const forced = [...left].find(([w, qs]) => w !== prev && qs.length > remaining - qs.length)?.[0];
    const allowed = [...left.keys()].filter((w) => w !== prev);
    const word = forced ?? (allowed.length ? pickWeighted(allowed, left, random) : mustExist(prev));
    const list = mustExist(left.get(word));
    out.push(mustExist(list.pop()));
    if (list.length === 0) left.delete(word);
    prev = word;
  }
  return out;
}

// A word chosen in proportion to how many questions it has left, so every question is equally likely next.
function pickWeighted(words: string[], left: Map<string, Question[]>, random: () => number): string {
  const count = (w: string) => mustExist(left.get(w)).length;
  const total = words.reduce((n, w) => n + count(w), 0);
  let r = random() * total;
  for (const w of words) {
    r -= count(w);
    if (r < 0) return w;
  }
  return words[words.length - 1];
}

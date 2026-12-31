import { mustExist } from "../../../lib/mustExist";
import type { Question } from "../../../types";
import { shuffle } from "./shuffle";
import { byWord } from "./wordTypes";

// How far apart two questions about the same word stand (screens.md, "How questions are picked").
const GAP = 3;

type Counts = Map<string, number>; // questions still to place, by word

// Random order with questions about the same word GAP apart. When the words are too few for that,
// never next to each other if that can be avoided, and GAP apart as often as possible.
export function spreadOut(questions: Question[], random: () => number): Question[] {
  const left = byWord(shuffle([...questions], random));
  const counts: Counts = new Map([...left].map(([word, own]) => [word, own.length]));
  const words = keepsApart(counts, []) ? randomOrderApart(counts, random) : layOut(counts, []);
  return words.map((word) => mustExist(left.get(word)?.pop()));
}

// At each step, a random word not in the last GAP - 1 places, in proportion to how many questions it
// has left, but only one after which the rest can still be kept apart.
function randomOrderApart(counts: Counts, random: () => number): string[] {
  const placed: string[] = [];
  for (let left = counts; left.size;) {
    const recent = new Set(placed.slice(-(GAP - 1)));
    let options = [...left.keys()].filter((w) => !recent.has(w));
    let found: string | undefined;
    while (options.length && !found) {
      const pick = pickWeighted(options, left, random);
      if (keepsApart(oneLess(left, pick), [...placed, pick])) found = pick;
      else options = options.filter((w) => w !== pick);
    }
    const word = mustExist(found); // the word layOut would take always fits
    placed.push(word);
    left = oneLess(left, word);
  }
  return placed;
}

// layOut keeps the words GAP apart whenever any order can.
function keepsApart(counts: Counts, placed: string[]): boolean {
  const order = [...placed, ...layOut(counts, placed)];
  return order.every((w, i) => i < placed.length || !order.slice(Math.max(0, i - GAP + 1), i).includes(w));
}

// The words to follow `placed`, with nothing left to chance.
function layOut(counts: Counts, placed: string[]): string[] {
  const order = [...placed];
  for (let left = counts; left.size;) {
    const word = nextWord(left, order);
    order.push(word);
    left = oneLess(left, word);
  }
  return order.slice(placed.length);
}

function nextWord(left: Counts, order: string[]): string {
  // A word with more than half of what is left must go now, or it ends up next to itself.
  const total = [...left.values()].reduce((a, b) => a + b, 0);
  const crowding = [...left].find(([, n]) => n > total / 2)?.[0];
  if (crowding && crowding !== order.at(-1)) return crowding;

  const lastAt = new Map(order.map((w, i) => [w, i]));
  const longestAgo = [...left.keys()].sort((a, b) => (lastAt.get(a) ?? -1) - (lastAt.get(b) ?? -1));
  const recent = new Set(order.slice(-(GAP - 1)));
  const free = longestAgo.filter((w) => !recent.has(w));
  const mostLeft = free.sort((a, b) => mustExist(left.get(b)) - mustExist(left.get(a)))[0];
  // With every word recent, the crowding one has to stand close to itself somewhere anyway.
  return mostLeft ?? crowding ?? longestAgo[0];
}

function oneLess(counts: Counts, word: string): Counts {
  const rest = new Map(counts);
  const n = mustExist(rest.get(word)) - 1;
  if (n) rest.set(word, n);
  else rest.delete(word);
  return rest;
}

// A word chosen in proportion to how many questions it has left, so every question is equally likely next.
function pickWeighted(words: string[], left: Counts, random: () => number): string {
  const count = (w: string) => mustExist(left.get(w));
  const total = words.reduce((n, w) => n + count(w), 0);
  let r = random() * total;
  for (const w of words) {
    r -= count(w);
    if (r < 0) return w;
  }
  return words[words.length - 1];
}

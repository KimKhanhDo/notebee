// In place.
export function shuffle<T>(xs: T[], random: () => number): T[] {
  for (let i = xs.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [xs[i], xs[j]] = [xs[j], xs[i]];
  }
  return xs;
}

// A copy, e.g. a question's options for one run.
export function shuffled<T>(xs: readonly T[], random: () => number = Math.random): T[] {
  return shuffle([...xs], random);
}

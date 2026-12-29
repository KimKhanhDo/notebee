// For a value the code has already made sure is there, where the types cannot show it (a key just
// listed from a Map, an element written in index.html). If that is ever wrong, it says so here
// instead of passing undefined on.
export function mustExist<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error("A value the code relies on is missing");
  return value;
}

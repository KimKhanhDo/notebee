// Only where the code has already made sure and the types cannot show it.
export function mustExist<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error("A value the code relies on is missing");
  return value;
}

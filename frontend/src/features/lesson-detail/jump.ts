export interface PartPosition {
  id: string;
  top: number; // the top of the part's block, from the top of the window
}

// The part on screen is the lowest one whose top has passed `line`. The part just jumped to wins
// while its top is on screen above the line, so the next one cannot beat a short part. Of two side
// by side, the first wins. At the bottom of the page a part near the end may never reach the line.
export function activePart(
  parts: PartPosition[],
  line: number,
  atBottom: boolean,
  jumped?: string,
): string | undefined {
  if (parts.length === 0) return undefined;
  if (atBottom) {
    const target = parts.find((p) => p.id === jumped);
    return target && target.top >= 0 ? target.id : parts[parts.length - 1].id;
  }
  const target = parts.find((p) => p.id === jumped);
  if (target && target.top >= 0 && target.top <= line) return target.id;
  const passed = parts.filter((p) => p.top <= line);
  if (passed.length === 0) return undefined;
  const top = Math.max(...passed.map((p) => p.top));
  return passed.find((p) => p.top === top)?.id;
}

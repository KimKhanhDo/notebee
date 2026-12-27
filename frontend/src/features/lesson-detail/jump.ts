// S3 "Jump to": which part the slim bar fills blue. Worked out by the frontend, never stored.

export interface PartPosition {
  id: string;
  top: number; // the top of the part's block, from the top of the window
}

// The part on screen is the lowest one whose top has passed `line` (just under the slim bar).
// The part just jumped to wins while its top is still on screen above the line, so a short part
// is not beaten by the next one, which has passed the line too. Grammar and Study tips can sit
// side by side with the same top: then the first wins. At the bottom of the page a part near the end may never reach the line, so the
// one just jumped to wins if it is on screen, else the last part.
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

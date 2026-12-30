export function praiseFor(percent: number): string {
  if (percent >= 100) return "Perfect!";
  if (percent >= 80) return "Great work!";
  if (percent >= 50) return "Good effort!";
  return "Keep going!";
}

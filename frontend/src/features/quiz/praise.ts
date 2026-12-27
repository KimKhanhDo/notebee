// The red-pen word beside the score on the end-of-quiz screen (screens.md, "S4 - Quiz").
export function praiseFor(percent: number): string {
  if (percent >= 100) return "Perfect!";
  if (percent >= 80) return "Great work!";
  if (percent >= 50) return "Good effort!";
  return "Keep going!";
}

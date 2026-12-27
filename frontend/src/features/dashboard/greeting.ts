// The S5 heading (screens.md, S5-AC9): "Good morning, Kim" by the time of day on the learner's own clock.
export function greeting(now: Date, name: string | undefined): string {
  const hour = now.getHours();
  const part = hour >= 5 && hour < 12 ? "morning" : hour >= 12 && hour < 18 ? "afternoon" : "evening";
  const firstName = name?.trim().split(/\s+/)[0];
  return firstName ? `Good ${part}, ${firstName}` : `Good ${part}`;
}

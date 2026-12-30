export function nextTab(key: string, current: number, count: number): number | undefined {
  return {
    ArrowLeft: (current + count - 1) % count,
    ArrowRight: (current + 1) % count,
    Home: 0,
    End: count - 1,
  }[key];
}

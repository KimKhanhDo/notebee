export function sourceDisplay(source: string): { text: string; href?: string } {
  try {
    const u = new URL(source);
    if (u.protocol === "http:" || u.protocol === "https:")
      return { text: u.hostname.replace(/^www\./, ""), href: source };
  } catch {
    // not a URL: a name
  }
  return { text: source };
}

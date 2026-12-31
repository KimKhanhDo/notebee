export function sourceDisplay(source?: string, link?: string): { text: string; href?: string } | undefined {
  const site = source ? siteOf(source) : undefined;
  if (link) return { text: source && !site ? source : (siteOf(link) ?? link), href: link };
  if (!source) return undefined;
  return site ? { text: site, href: source } : { text: source };
}

// Undefined for anything that is not a web address, such as a source's name.
function siteOf(text: string): string | undefined {
  try {
    const u = new URL(text);
    if (u.protocol === "http:" || u.protocol === "https:") return u.hostname.replace(/^www\./, "");
  } catch {
    // not a URL
  }
  return undefined;
}

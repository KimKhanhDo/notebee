// S1 pages (screens.md, S1-AC13): 8 lessons a page, the page kept in the URL (?page=).

export const PAGE_SIZE = 8;

export interface Page {
  page: number; // 1-based, kept inside the list
  pageCount: number;
  start: number; // index of the first lesson on the page
  end: number; // index after the last one
}

export function pageOf(total: number, requested: number): Page {
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(Math.max(1, requested), pageCount);
  const start = (page - 1) * PAGE_SIZE;
  return { page, pageCount, start, end: Math.min(start + PAGE_SIZE, total) };
}

export function pageFromParams(p: URLSearchParams): number {
  const n = Number.parseInt(p.get("page") ?? "", 10);
  return Number.isFinite(n) && n > 0 ? n : 1;
}

// The page buttons: the first and last page, the current one and its neighbours, and "gap"
// where pages are left out. Near either end three pages show, so the row keeps its length.
export function pageButtons(page: number, pageCount: number): (number | "gap")[] {
  if (pageCount <= 7) return Array.from({ length: pageCount }, (_, i) => i + 1);
  const keep = new Set([1, pageCount, page - 1, page, page + 1]);
  if (page <= 2) keep.add(3);
  if (page >= pageCount - 1) keep.add(pageCount - 2);
  const pages = [...keep].filter((n) => n >= 1 && n <= pageCount).sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  pages.forEach((n, i) => {
    const prev = pages[i - 1];
    if (prev !== undefined && n - prev === 2)
      out.push(prev + 1); // one missing page: show it
    else if (prev !== undefined && n - prev > 2) out.push("gap");
    out.push(n);
  });
  return out;
}

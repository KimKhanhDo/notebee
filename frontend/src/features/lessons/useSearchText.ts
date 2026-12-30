import { useEffect, useRef, useState } from "react";
import type { LessonFilters } from "../../api/client";
import { hasFilters, type FiltersChange } from "./filters";

const SEARCH_DELAY_MS = 300;

export function useSearchText(filters: LessonFilters, onChange: FiltersChange) {
  const urlQ = filters.q ?? "";
  const [text, setText] = useState(urlQ);
  const written = useRef(urlQ); // the last search this box put in the URL

  // Only for changes made elsewhere (Back): copying our own write would lose letters typed meanwhile.
  useEffect(() => {
    if (urlQ === written.current) return;
    written.current = urlQ;
    setText(urlQ);
  }, [urlQ]);

  useEffect(() => {
    const q = text.trim();
    if (q === urlQ) return;
    const t = setTimeout(() => {
      written.current = q;
      // Only a new search adds a history entry, so one Back returns to the full list.
      onChange({ ...filters, q }, { replace: !!filters.q });
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(t);
  }, [text, urlQ, filters, onChange]);

  const clear = () => {
    written.current = "";
    setText("");
    if (hasFilters(filters)) onChange({}); // nothing in the URL yet: no new history entry
  };

  const clearSearch = () => {
    written.current = "";
    setText("");
    if (filters.q) onChange({ ...filters, q: undefined });
  };

  return { text, setText, clear, clearSearch, dirty: text.trim() !== "" };
}

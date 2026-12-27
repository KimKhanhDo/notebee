// The S1 search box text. The box updates at once; the URL (and the search) waits until
// typing pauses. "Clear filters" also clears text that has not reached the URL yet; "Clear search"
// clears only the search and keeps the filters.
import { useEffect, useRef, useState } from "react";
import type { LessonFilters } from "../../api/client";
import { hasFilters, type FiltersChange } from "./filters";

const SEARCH_DELAY_MS = 300;

export function useSearchText(filters: LessonFilters, onChange: FiltersChange) {
  const urlQ = filters.q ?? "";
  const [text, setText] = useState(urlQ);
  const written = useRef(urlQ); // the last search this box put in the URL

  // Copy the URL into the box only for changes made elsewhere (Back button).
  // Our own write is skipped, so letters typed while it lands are not lost.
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
      // Starting a search adds a history entry, so Back returns to the full list;
      // refining an existing search replaces it instead of adding one per pause.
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

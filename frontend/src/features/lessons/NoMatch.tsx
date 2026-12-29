// S1-AC16: what was searched for, and a way out in the same line. With filters and no search,
// "Clear filters" above is the way out.
import type { LessonFilters } from "../../api/client";
import { TextButton } from "../../components/Button";
import { NOTE } from "./note";

export function NoMatch({ filters, onClearSearch }: { filters: LessonFilters; onClearSearch: () => void }) {
  if (!filters.q) return <p className={NOTE}>No lessons match these filters.</p>;
  const filtered = !!(filters.level || filters.topic || filters.series);
  // "!" because TextButton sets its own colour and font.
  return (
    <p className={NOTE}>
      No lessons match <strong className="text-ink">"{filters.q}"</strong>
      {filtered ? " with these filters." : "."}{" "}
      <TextButton className="font-bold! text-blue-ink! underline-offset-3" onClick={onClearSearch}>
        Clear search
      </TextButton>
    </p>
  );
}

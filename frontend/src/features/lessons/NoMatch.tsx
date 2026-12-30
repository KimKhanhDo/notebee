import type { LessonFilters } from "../../api/client";
import { TextButton } from "../../components/Button";
import { countChosen } from "./filters";
import { NOTE } from "./sheet";

export function NoMatch({ filters, onClearSearch }: { filters: LessonFilters; onClearSearch: () => void }) {
  // S1-AC16: with filters and no search, "Clear filters" above is the way out.
  if (!filters.q) return <p className={NOTE}>No lessons match these filters.</p>;
  const filtered = countChosen(filters) > 0;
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

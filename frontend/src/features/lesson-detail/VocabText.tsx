// Plain notes text with every vocabulary term in bold, so the bold follows the word list. The transcript
// adds the yellow highlighter; the summary keeps bold only, so a short paragraph with many words stays calm.
import { boldTerms } from "../../lib/lesson";

export function VocabText({ text, terms, highlight = false }: { text: string; terms: string[]; highlight?: boolean }) {
  return (
    <>
      {boldTerms(text, terms).map((p, i) =>
        p.bold ? (
          <strong key={i} className={highlight ? "highlight" : undefined}>
            {p.text}
          </strong>
        ) : (
          <span key={i}>{p.text}</span>
        ),
      )}
    </>
  );
}

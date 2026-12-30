import { boldTerms } from "./boldTerms";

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

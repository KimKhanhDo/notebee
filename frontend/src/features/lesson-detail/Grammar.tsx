// The grammar points: the pattern in blue highlighter (yellow stays for vocabulary), how it is used,
// and an example.
import type { GrammarPoint } from "../../types";
import { SCROLL_LIST } from "./Section";

export function Grammar({ points }: { points: GrammarPoint[] }) {
  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scroll box: the keyboard must reach it to scroll
    <ul className={SCROLL_LIST} tabIndex={0} aria-label="Grammar points">
      {points.map((g, i) => (
        <li key={i} className="border-b border-rule-soft py-3.5 first:pt-0 last:border-0 last:pb-0">
          <p className="mt-0 mb-1 font-read text-ink">
            <strong className="marker [--marker:var(--grammar-marker)]">{g.structure}</strong>
          </p>
          <p className="mt-0 mb-1.5 text-ink-soft" lang="vi">
            {g.usage}
          </p>
          <p className="m-0 pl-3 font-read text-ink before:font-extrabold before:text-blue before:content-['→_']">
            {g.example}
          </p>
        </li>
      ))}
    </ul>
  );
}

// The study tips, numbered by hand.
import { SCROLL_LIST } from "./Section";

const TIP =
  "grid grid-cols-[28px_1fr] gap-2 border-b border-rule-soft py-2 [counter-increment:tip] before:font-hand before:text-[1.2rem] before:leading-[1.3] before:text-blue before:content-[counter(tip)] first:pt-0 last:border-0 last:pb-0";

export function Tips({ tips }: { tips: string[] }) {
  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scroll box: the keyboard must reach it to scroll
    <ol className={`${SCROLL_LIST} [counter-reset:tip]`} lang="vi" tabIndex={0} aria-label="Study tips">
      {tips.map((t, i) => (
        <li key={i} className={TIP}>
          {t}
        </li>
      ))}
    </ol>
  );
}

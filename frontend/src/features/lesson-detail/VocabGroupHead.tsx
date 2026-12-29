// A vocabulary group's name and its number of words, in both modes of S3: a thin grey-blue bar with
// a faint band fading out to the right.
import { wordCount } from "./words";

export function VocabGroupHead({ id, name, words }: { id: string; name: string; words: number }) {
  return (
    <div className="mb-2 flex items-baseline gap-2.5 rounded-r-[6px] bg-[linear-gradient(90deg,color-mix(in_srgb,var(--slate)_7%,var(--paper)),transparent_70%)] px-3.5 py-1 [border-left:2px_solid_var(--slate)]">
      <h3 id={id} className="m-0 text-md font-extrabold text-slate-ink">
        {name}
      </h3>
      <span className="text-[0.82rem] font-bold text-ink-soft">{wordCount(words)}</span>
    </div>
  );
}

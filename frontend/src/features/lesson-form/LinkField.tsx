// The link to the lesson page: the main field of S2, with a link icon inside it.
import type { Ref } from "react";
import { TextInput } from "../../components/TextFields";
import { RequiredStar } from "../../components/Field";
import { LinkIcon } from "./icons";

interface Props {
  id: string;
  value: string;
  hidden: boolean; // another way is chosen, so the link is not needed
  invalid: boolean;
  onChange: (link: string) => void;
  ref: Ref<HTMLInputElement>;
}

export function LinkField({ id, value, hidden, invalid, onChange, ref }: Props) {
  return (
    // "[&[hidden]]:hidden": "flex" alone would show it while hidden.
    <div className="flex flex-col gap-1.5 text-[0.88rem] font-extrabold [&[hidden]]:hidden" hidden={hidden}>
      <label htmlFor={id}>
        Link
        <RequiredStar />
      </label>
      <div className="relative [&_svg]:pointer-events-none [&_svg]:absolute [&_svg]:top-1/2 [&_svg]:left-4 [&_svg]:size-5 [&_svg]:-translate-y-1/2 [&_svg]:text-blue">
        <LinkIcon />
        {/* Taller than the other boxes; "!" because the box has its own height, padding and size. */}
        <TextInput
          id={id}
          className="min-h-[54px]! pl-12! text-base!"
          value={value}
          placeholder="Paste the lesson page, e.g. https://www.bbc.co.uk/learningenglish/..."
          required={!hidden}
          aria-invalid={invalid || undefined}
          aria-describedby={`${id}-hint`}
          ref={ref}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
      <p id={`${id}-hint`} className="mt-1.5 mb-0 text-[0.85rem] font-semibold text-ink-soft">
        The app reads the page and makes the notes and the quiz.
      </p>
    </div>
  );
}

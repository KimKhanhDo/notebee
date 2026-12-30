import type { ReactNode } from "react";

interface Props {
  title: string;
  label?: string; // the heading's name for a screen reader, when the title alone is not enough
  children: ReactNode; // the line under the title
}

export function QuizTitle({ title, label, children }: Props) {
  return (
    <div>
      <h1 className="m-0 mb-1 text-xl font-black text-blue-ink" aria-label={label}>
        {title}
      </h1>
      <p className="m-0 text-[0.9rem] font-semibold text-ink-soft">{children}</p>
    </div>
  );
}

import type { ReactNode } from "react";

interface Props {
  title: string;
  label?: string; // the heading's name for a screen reader, when the title alone is not enough
  children: ReactNode; // the line under the title
}

export function QuizTitle({ title, label, children }: Props) {
  return (
    <div>
      <h1 className="mb-1 text-xl font-black text-blue-ink" aria-label={label}>
        {title}
      </h1>
      <p className="text-[0.9rem] font-semibold text-ink-soft">{children}</p>
    </div>
  );
}

import type { ReactNode } from "react";

interface Props {
  id: string; // of the heading
  title: string;
  aside?: ReactNode;
  className: string;
  children: ReactNode;
}

export function DashboardCard({ id, title, aside, className, children }: Props) {
  return (
    <section className={`rounded-(--radius) bg-paper p-(--pad) shadow-paper ${className}`} aria-labelledby={id}>
      <div className="mb-3 flex items-center gap-1">
        <h2 id={id} className="m-0 text-md font-extrabold text-ink-soft">
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

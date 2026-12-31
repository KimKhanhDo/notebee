import { useId, type ReactNode } from "react";

const ALONE = "min-h-dvh px-4 py-6";
// Inside the layout, the heights leave out <main>'s padding.
const IN_LAYOUT = "min-h-[calc(100dvh-120px-env(safe-area-inset-bottom))] md:min-h-[calc(100dvh-80px)]";

interface Props {
  picture: ReactNode;
  title: string;
  text: string;
  children: ReactNode; // the buttons
  alone?: boolean; // the whole screen, with no sidebar
}

export function PageCard({ picture, title, text, children, alone = false }: Props) {
  const titleId = useId();
  return (
    <div className={`grid place-items-center ${alone ? ALONE : IN_LAYOUT}`}>
      <section
        className="w-[min(23.75rem,100%)] rounded-(--radius) bg-paper px-7 pt-[26px] pb-6 text-center shadow-card"
        role="alert"
        aria-labelledby={titleId}
      >
        {picture}
        <h1 id={titleId} className="mb-1.5 text-lg font-extrabold text-balance text-blue-ink">
          {title}
        </h1>
        <p className="mx-auto mb-5 max-w-[32ch] text-ink-soft">{text}</p>
        <div className="flex flex-wrap justify-center gap-2.5">{children}</div>
      </section>
    </div>
  );
}

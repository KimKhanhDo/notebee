import { useId, type ReactNode, type Ref } from "react";

interface Props {
  title: string;
  headingRef?: Ref<HTMLHeadingElement>; // to move the focus to the heading
  children: ReactNode;
}

export function SettingsCard({ title, headingRef, children }: Props) {
  const id = useId();
  return (
    <section className="rounded-(--radius) bg-paper p-(--pad) shadow-paper" aria-labelledby={id}>
      {/* No ring: the heading only gets the focus from code. */}
      <h2
        id={id}
        className="mb-3.5 text-lg font-black focus-visible:shadow-none!"
        ref={headingRef}
        tabIndex={headingRef ? -1 : undefined}
      >
        {title}
      </h2>
      {children}
    </section>
  );
}

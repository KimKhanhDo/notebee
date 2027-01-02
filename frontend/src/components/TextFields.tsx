import type { ComponentProps, ReactNode } from "react";

// The focus look is only a blue line, on an invalid box too. "!": the ring of ":focus-visible" in
// base.css is outside Tailwind's layers and would win. At least 16px on a touch screen, or iPhone
// Safari zooms in on the box.
const BOX =
  "min-h-11 w-full rounded-sm border border-rule bg-paper text-[0.95rem] font-normal text-ink transition-[border-color] placeholder:text-ink-soft focus-visible:border-blue! focus-visible:shadow-none! aria-invalid:border-red-pen pointer-coarse:text-base";
export const BOX_LABEL = "flex flex-col gap-1.5 text-[0.88rem] font-extrabold";
const PLAIN = "px-3.5 py-2.5";
const LINED = "ruled-[28px] px-3.5 py-1.5 leading-7"; // leading-7 is 28px: one ruled line

export function TextInput({ className = "", ...props }: ComponentProps<"input">) {
  return <input {...props} className={`${BOX} ${PLAIN} ${className}`} />;
}

export function TextArea({
  lined = false,
  ...props
}: Omit<ComponentProps<"textarea">, "className"> & { lined?: boolean }) {
  return <textarea {...props} className={`${BOX} ${lined ? LINED : PLAIN}`} />;
}

export function SelectBox(props: Omit<ComponentProps<"select">, "className">) {
  return <select {...props} className={`${BOX} ${PLAIN}`} />;
}

export function FieldError({ id, alert = false, children }: { id?: string; alert?: boolean; children: ReactNode }) {
  const Tag = alert ? "p" : "span";
  return (
    <Tag
      id={id}
      role={alert ? "alert" : undefined}
      className={`text-[0.8125rem] font-bold text-red-pen ${alert ? "my-[1em]" : ""}`}
    >
      {children}
    </Tag>
  );
}

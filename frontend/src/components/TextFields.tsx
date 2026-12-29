// The boxes of the lesson forms (S2 and S3 edit mode): a line of text, ruled or plain text, a drop-down,
// and the message under a box that is wrong.
import type { ComponentProps, ReactNode } from "react";
import "./TextFields.css";

// The focus look is only a blue line, so a focused box that is invalid is blue too. "!" because the
// ring of ":focus-visible" in theme.css, outside Tailwind's layers, would win. At least 16px on a touch
// screen: under that, iPhone Safari zooms the page in when a box is tapped.
const BOX =
  "min-h-11 w-full rounded-sm border border-rule bg-paper [font-family:inherit] text-[0.95rem] font-normal text-ink transition-[border-color] placeholder:text-ink-soft focus-visible:border-blue! focus-visible:shadow-none! aria-invalid:border-red-pen pointer-coarse:text-base";
// A box's name above it.
export const BOX_LABEL = "flex flex-col gap-1.5 text-[0.88rem] font-extrabold";
const PLAIN = "px-3.5 py-2.5 leading-[inherit]";
const LINED = "lined px-3.5 py-1.5 leading-7"; // the lines are 28px apart (TextFields.css)

export function TextInput({ className = "", ...props }: ComponentProps<"input">) {
  return <input {...props} className={`${BOX} ${PLAIN} ${className}`} />;
}

export function TextArea({
  lined = false,
  ...props
}: Omit<ComponentProps<"textarea">, "className"> & { lined?: boolean }) {
  return <textarea {...props} className={`${BOX} resize-y ${lined ? LINED : PLAIN}`} />;
}

export function SelectBox(props: Omit<ComponentProps<"select">, "className">) {
  return <select {...props} className={`${BOX} ${PLAIN}`} />;
}

// "alert" for a message that appears on its own, to be read out at once.
export function FieldError({ alert = false, children }: { alert?: boolean; children: ReactNode }) {
  const Tag = alert ? "p" : "span";
  return (
    <Tag role={alert ? "alert" : undefined} className="text-[0.8125rem] font-bold text-red-pen">
      {children}
    </Tag>
  );
}

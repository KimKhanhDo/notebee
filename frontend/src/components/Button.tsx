import type { ComponentProps } from "react";
import { Link } from "react-router";

const BASE =
  "inline-flex cursor-pointer items-center justify-center gap-2 font-bold no-underline transition-[background-color,translate] not-disabled:active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:size-[17px] [&_svg]:flex-none";

const QUIET = "bg-paper shadow-[inset_0_0_0_1.5px_var(--rule)] hover:not-disabled:bg-blue-tint";

const VARIANT = {
  primary: "bg-blue text-on-blue hover:not-disabled:bg-blue-hover",
  quiet: `${QUIET} text-blue-ink`,
  soft: "bg-blue-tint text-blue-ink hover:not-disabled:bg-blue-light",
  // Has just done its job, such as copying.
  done: "bg-green-tint text-green-tick shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--green-tick)_35%,transparent)]",
  danger: "bg-red-pen text-on-blue hover:not-disabled:bg-red-pen-hover",
  // Inside a red message.
  onRed:
    "bg-paper text-red-pen shadow-[inset_0_0_0_1.5px_color-mix(in_srgb,var(--red-pen)_35%,var(--paper))] hover:not-disabled:bg-[color-mix(in_srgb,var(--red-pen)_10%,var(--paper))]",
  // A Delete repeated on every row stays grey, so the list is not a column of red.
  dangerQuiet: `${QUIET} text-ink-soft hover:not-disabled:text-red-pen`,
  // A Delete that stands alone: grey at rest, red as a whole under the pointer.
  dangerOnHover:
    "bg-paper text-ink-soft shadow-[inset_0_0_0_1.5px_var(--rule)] hover:not-disabled:bg-red-tint hover:not-disabled:text-red-pen hover:not-disabled:shadow-[inset_0_0_0_1.5px_color-mix(in_srgb,var(--red-pen)_35%,var(--paper))]",
};

const SIZE = {
  normal: "min-h-11 rounded-sm px-5 py-2",
  medium: "min-h-10 rounded-sm px-4.5 py-2 text-sm pointer-coarse:min-h-11",
  small: "min-h-9 rounded-[10px] px-3 py-[5px] text-sm",
  pill: "min-h-9.5 rounded-pill px-3.75 py-1.5 text-[0.92rem]",
  compact: "min-h-11 rounded-sm px-5 py-2 md:min-h-9 md:rounded-[10px] md:px-4 md:py-1.5 md:text-[0.92rem]",
};

interface Look {
  variant?: keyof typeof VARIANT;
  size?: keyof typeof SIZE;
  className?: string;
}

function look({ variant = "primary", size = "normal", className = "" }: Look) {
  return `${BASE} ${VARIANT[variant]} ${SIZE[size]} ${className}`.trim();
}

export function Button({ variant, size, className, type = "button", ...props }: Look & ComponentProps<"button">) {
  return <button {...props} type={type} className={look({ variant, size, className })} />;
}

export function ButtonLink({ variant, size, className, ...props }: Look & ComponentProps<typeof Link>) {
  return <Link {...props} className={look({ variant, size, className })} />;
}

export function TextButton({ className = "", ...props }: Omit<ComponentProps<"button">, "type">) {
  return <button {...props} type="button" className={`cursor-pointer text-blue underline ${className}`.trim()} />;
}

// Buttons: one shape everywhere. A link that looks like a button is a ButtonLink, and TextButton looks
// like a link but does something.
// The class names "button" and "link-button" have no rules of their own: screens not moved to Tailwind
// yet restyle buttons through ".x .button". Clean-up 9 removes them, once nothing selects them.
import type { ComponentProps } from "react";
import { Link } from "react-router";

// Text size and line height are the parent's.
const BASE =
  "button inline-flex cursor-pointer items-center justify-center gap-2 border-0 [font-family:inherit] leading-[inherit] font-bold no-underline transition-[background-color,translate] not-disabled:active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:size-[17px] [&_svg]:flex-none";

// Paper with a thin outline, for the second action beside a blue one.
const QUIET = "bg-paper shadow-[inset_0_0_0_1.5px_var(--rule)] hover:not-disabled:bg-blue-tint";

const VARIANT = {
  primary: "bg-blue text-on-blue hover:not-disabled:bg-blue-hover",
  quiet: `${QUIET} text-blue-ink`,
  danger: "bg-red-pen text-on-blue hover:not-disabled:brightness-92",
  // A Delete repeated on every row stays grey, so the list is not a column of red.
  dangerQuiet: `${QUIET} text-ink-soft hover:not-disabled:text-red-pen`,
};

const SIZE = {
  normal: "min-h-11 rounded-sm px-5 py-2 text-[length:inherit]",
  // Quieter than the page's main buttons, to sit in the blocks of S5. A finger still gets 44px.
  medium: "min-h-10 rounded-sm px-4.5 py-2 text-sm pointer-coarse:min-h-11",
  small: "min-h-9 rounded-[10px] px-3 py-[5px] text-sm",
  // Smaller on a wide screen; a phone keeps 44px for the finger.
  compact:
    "min-h-11 rounded-sm px-5 py-2 text-[length:inherit] md:min-h-9 md:rounded-[10px] md:px-4 md:py-1.5 md:text-[0.92rem]",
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
  return (
    <button
      {...props}
      type="button"
      className={`link-button cursor-pointer border-0 bg-transparent p-0 text-blue underline [font:inherit] ${className}`.trim()}
    />
  );
}

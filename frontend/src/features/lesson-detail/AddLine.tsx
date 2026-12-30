import type { ComponentProps } from "react";
import { Icon } from "../../components/Icon";

const LINE =
  "flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-sm border-2 border-dashed border-blue-light bg-transparent [font-family:inherit] text-[0.92rem] leading-[inherit] font-extrabold text-blue-ink transition-[background-color] hover:not-disabled:bg-blue-tint disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:size-[17px]";

export function AddLine({ className, children, ...props }: Omit<ComponentProps<"button">, "type">) {
  return (
    <button {...props} type="button" className={`${LINE} ${className}`}>
      <Icon name="add" />
      {children}
    </button>
  );
}

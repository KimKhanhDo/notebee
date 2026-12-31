import type { ReactNode } from "react";
import { Icon } from "../../components/Icon";

export function KeyPlan({ children }: { children: ReactNode }) {
  return (
    <p className="mb-4.5 flex max-w-[62ch] items-start gap-2.5 text-ink-soft [&_svg]:mt-0.5 [&_svg]:size-5 [&_svg]:flex-none [&_svg]:text-blue">
      <Icon name="info" />
      <span>{children}</span>
    </p>
  );
}

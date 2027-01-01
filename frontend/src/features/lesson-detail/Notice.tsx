import type { ReactNode } from "react";

const TONE = {
  info: "bg-blue-tint text-blue-ink",
  error: "bg-red-tint text-red-pen",
  wait: "bg-rule-soft text-ink-soft",
};

const NORMAL = {
  box: "mt-[18px] gap-x-3.5 gap-y-3 rounded-sm py-3 pr-3.5 pl-4 text-[0.92rem]",
  words: "gap-3.5",
  icon: "[&>svg]:size-5",
};
const SMALL = {
  box: "mt-[22px] w-fit max-w-full gap-2 rounded-[10px] px-3 py-2 text-[0.84rem]",
  words: "gap-2",
  icon: "[&>svg]:size-4",
};

// On a phone the button has a row of its own.
const WITH_ACTION = "max-md:w-auto max-md:flex-wrap max-md:p-3";
const ACTION = "ml-2 flex-none max-md:mt-1 max-md:ml-0 max-md:w-full max-md:*:min-h-11 max-md:*:w-full";

interface Props {
  tone: keyof typeof TONE;
  small?: boolean;
  icon: ReactNode;
  action?: ReactNode; // a button or a link
  children: ReactNode;
}

export function Notice({ tone, small = false, icon, action, children }: Props) {
  const Box = tone === "error" ? "p" : "div";
  const size = small ? SMALL : NORMAL;
  return (
    <Box
      className={`flex items-center font-bold ${TONE[tone]} ${size.box} ${action ? WITH_ACTION : ""}`}
      role={tone === "error" ? "alert" : "status"}
    >
      <span className={`flex min-w-0 items-start ${size.words}`}>
        {/* As tall as one line, so the icon stays level with the first. */}
        <span className={`flex h-[1lh] flex-none items-center ${size.icon}`}>{icon}</span>
        <span>{children}</span>
      </span>
      {action && <span className={ACTION}>{action}</span>}
    </Box>
  );
}

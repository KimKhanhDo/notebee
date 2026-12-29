// A tinted box that says what is going on. An error is read out at once; the rest wait their turn.
import type { ReactNode } from "react";

const TONE = {
  info: "bg-blue-tint text-blue-ink",
  error: "bg-red-tint text-red-pen",
  wait: "bg-rule-soft text-ink-soft",
};

const NORMAL = "mt-[18px] gap-x-3.5 gap-y-3 rounded-sm py-3 pr-3.5 pl-4 text-[0.92rem] [&>svg]:size-5";
// Under the lesson's title: small, and only as wide as its message.
const SMALL = "mt-[22px] w-fit max-w-full gap-2 rounded-[10px] px-3 py-2 text-[0.84rem] [&>svg]:size-4";

interface Props {
  tone: keyof typeof TONE;
  small?: boolean;
  children: ReactNode;
}

export function Notice({ tone, small = false, children }: Props) {
  const Box = tone === "error" ? "p" : "div";
  return (
    <Box
      className={`mx-0 mb-0 flex items-center font-bold [&>p]:m-0 [&>svg]:flex-none ${TONE[tone]} ${small ? SMALL : NORMAL}`}
      role={tone === "error" ? "alert" : "status"}
    >
      {children}
    </Box>
  );
}

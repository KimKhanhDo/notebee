import trophy from "../../assets/trophy.png";
import { praiseFor } from "./praise";

export function ScoreBlock({ percent, correct, total }: { percent: number; correct: number; total: number }) {
  return (
    <div className="flex items-center gap-6.5 px-7 py-6.5 max-sm:relative max-sm:flex-col max-sm:items-start max-sm:gap-1.5 max-sm:p-4.5">
      <img
        className="size-28 flex-none max-sm:absolute max-sm:top-4.5 max-sm:right-4.5 max-sm:size-16"
        src={trophy}
        alt=""
        width="112"
        height="112"
      />
      <div>
        <span className="relative inline-block py-1.5 pr-4.5 pl-2.5">
          <span className="text-[4.2rem] leading-none font-semibold tracking-[-0.03em] tabular-nums max-sm:text-[3.2rem]">
            {percent}%
          </span>
          <svg
            className="absolute [inset:-14px_-16px_-12px_-14px] h-[calc(100%+26px)] w-[calc(100%+30px)] overflow-visible"
            viewBox="0 0 200 100"
            preserveAspectRatio="none"
            aria-hidden="true"
            focusable="false"
          >
            <path
              className="animate-quiz-draw fill-none stroke-red-pen stroke-[3] [stroke-dasharray:640] [stroke-dashoffset:640] [stroke-linecap:round] motion-reduce:animate-none motion-reduce:[stroke-dashoffset:0]"
              d="M30 18C70 2 168 4 190 38c16 26-20 52-88 56C40 97 6 78 10 50 13 31 40 15 80 10"
            />
          </svg>
        </span>
        <p className="m-0 mt-4.5 text-[1.1rem] font-bold text-ink-soft max-sm:mt-4">
          {correct} / {total} correct
        </p>
      </div>
      <p className="m-0 mt-1.5 ml-auto [transform:rotate(-5deg)] self-start pen text-[1.8rem] whitespace-nowrap max-sm:absolute max-sm:top-23 max-sm:right-5 max-sm:m-0 max-sm:text-[1.4rem]">
        {praiseFor(percent)}
      </p>
    </div>
  );
}

const ON_BLUE = "border-[rgb(255_255_255/0.4)] border-t-on-blue";
const ON_PAPER = "border-blue-light border-t-blue";
const SLOW = "animate-[spin_1.6s_linear_infinite]";
const QUICK = "animate-[spin_900ms_linear_infinite]";

export function Spinner({ onBlue = false, slow = false }: { onBlue?: boolean; slow?: boolean }) {
  return (
    <span
      className={`inline-block size-4.5 flex-none rounded-full border-[2.5px] ${onBlue ? ON_BLUE : ON_PAPER} ${slow ? SLOW : QUICK}`}
      aria-hidden="true"
    />
  );
}

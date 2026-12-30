// "slow" is S7's ring (screens.md, "S7 - Sign in").
export function Spinner({ onBlue = false, slow = false }: { onBlue?: boolean; slow?: boolean }) {
  const colours = onBlue ? "border-[rgb(255_255_255/0.4)] border-t-on-blue" : "border-blue-light border-t-blue";
  const speed = slow ? "animate-[spin_1.6s_linear_infinite]" : "animate-[spin_900ms_linear_infinite]";
  return (
    <span
      className={`inline-block size-4.5 flex-none rounded-full border-[2.5px] ${colours} ${speed}`}
      aria-hidden="true"
    />
  );
}

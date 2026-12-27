// A teacher's marks, drawn by hand: a tick on a right answer, a cross on a wrong one.
export function Tick({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <path d="M5 17.5c2.6 1.6 4.6 3.9 6.4 7.2C15 16 20.6 9.6 27.5 5.2" />
    </svg>
  );
}

export function Cross({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <path d="M7.5 7c5.2 5.6 11 11.6 17.5 18.5M24.5 6.5C18 13 12.5 19 7 25.8" />
    </svg>
  );
}

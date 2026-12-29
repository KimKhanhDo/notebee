// While a page loads: soft paper blocks in the shape of the page, fading in and out. They appear
// only after 300 ms (the animation in theme.css), so a quick page does not flash. Screen readers hear
// "Loading...".
type Shape = "dashboard" | "rows" | "page";

// Lines of different lengths, like text.
const LINES = ["h-4 w-[45%]", "h-3 w-[85%]", "h-3 w-[65%]"];
const LINE = "block animate-loading-breathe rounded-[6px]";

export function Loading({ shape = "page" }: { shape?: Shape }) {
  return (
    <div className="animate-loading-appear opacity-0">
      <span className="visually-hidden">Loading...</span>
      {shape === "dashboard" && (
        <div className="grid gap-(--gap) md:grid-cols-[1.35fr_1fr]" aria-hidden="true">
          <Block lines={3} className="" />
          <Block lines={2} className="" />
          <Block lines={4} className="md:col-span-full md:min-h-36" />
        </div>
      )}
      {shape === "rows" && (
        <div aria-hidden="true">
          <Block lines={2} />
          <Block lines={2} />
          <Block lines={2} />
        </div>
      )}
      {shape === "page" && (
        <div aria-hidden="true">
          <i className={`${LINE} mb-5 h-7 w-[min(18rem,60%)] bg-blue-tint`} />
          <Block lines={4} />
          <Block lines={3} />
        </div>
      )}
    </div>
  );
}

function Block({ lines, className = "mb-(--gap)" }: { lines: number; className?: string }) {
  return (
    <div className={`rounded-(--radius) bg-paper p-(--pad) shadow-paper ${className}`}>
      {Array.from({ length: lines }, (_, i) => (
        <i key={i} className={`${LINE} ${LINES[i % 3]} ${i === lines - 1 ? "mb-0" : "mb-3.5"} bg-rule-soft`} />
      ))}
    </div>
  );
}

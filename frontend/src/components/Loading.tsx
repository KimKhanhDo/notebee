// While a page loads: soft paper blocks in the shape of the page, fading in and out. They appear
// only after 300 ms (CSS), so a quick page does not flash. Screen readers hear "Loading...".
import "./loading.css";

type Shape = "dashboard" | "rows" | "page";

export function Loading({ shape = "page" }: { shape?: Shape }) {
  return (
    <div className={`loading loading--${shape}`}>
      <span className="visually-hidden">Loading...</span>
      {shape === "dashboard" && (
        <div className="loading__grid" aria-hidden="true">
          <Block lines={3} />
          <Block lines={2} />
          <Block lines={4} className="loading__wide" />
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
          <i className="loading__title" />
          <Block lines={4} />
          <Block lines={3} />
        </div>
      )}
    </div>
  );
}

function Block({ lines, className }: { lines: number; className?: string }) {
  return (
    <div className={className ? `loading__block ${className}` : "loading__block"}>
      {Array.from({ length: lines }, (_, i) => (
        <i key={i} />
      ))}
    </div>
  );
}

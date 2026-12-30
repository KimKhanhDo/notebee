import type { RunWord } from "./run";

export function StudyAgain({ words }: { words: RunWord[] }) {
  const withLessons = words.some((v) => v.lessonTitle); // in a review
  return (
    <div className="rounded-(--radius) bg-paper p-(--pad) shadow-paper">
      <h3 className="m-0 mb-1.5 flex items-center gap-2.5 text-md font-extrabold">
        Words to study again{" "}
        <span className="relative inline-grid h-7.5 w-8.5 place-items-center pen text-[1.25rem]">
          {words.length}
          <svg
            className="absolute inset-0 size-full fill-none stroke-red-pen stroke-[1.8]"
            viewBox="0 0 34 30"
            preserveAspectRatio="none"
            aria-hidden="true"
            focusable="false"
          >
            <path d="M8 5C17 1 30 3 31 13c1 9-9 14-17 14C6 27 2 21 3 14 4 9 9 6 15 5" />
          </svg>
        </span>
      </h3>
      <ul className="m-0 list-none p-0" aria-label="Words to study again">
        {words.map((v) => (
          <li
            key={v.id}
            className={`grid min-h-12 grid-cols-[minmax(0,200px)_minmax(0,1fr)] items-center [border-bottom:1px_solid_var(--rule-soft)] max-sm:min-h-0 max-sm:grid-cols-[1fr] max-sm:gap-0 max-sm:py-2 ${withLessons ? "gap-x-4 gap-y-0 py-2" : "gap-4"}`}
          >
            <strong
              className={`text-[1.02rem] font-extrabold ${v.lessonTitle ? "[grid-row:span_2] max-sm:[grid-row:auto]" : ""}`}
            >
              <span className="highlight">{v.term}</span>
              <span className="sr-only">: </span>
            </strong>
            <span className="font-semibold" lang="vi">
              {v.meaning}
            </span>
            {v.lessonTitle && (
              <span className="col-start-2 text-[0.8rem] font-bold text-ink-soft max-sm:col-start-1">
                {v.lessonTitle}
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

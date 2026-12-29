// S3 edit mode tabs (screens.md, S3 "Layout"): "Lesson info", "Notes" and "Words (N)", one part at
// a time. Every panel stays mounted while hidden, so a half-typed field or an open word form is
// kept when the owner looks at another tab. Arrow keys, Home and End move between the tabs.
import { useId, useRef, type KeyboardEvent, type ReactNode } from "react";

export interface Tab<K extends string> {
  key: K;
  label: string;
  count?: number; // shown in a small pill, read as "Words (6)"
  panel: ReactNode;
}

interface Props<K extends string> {
  tabs: Tab<K>[];
  current: K; // the page picks the tab, so "Done" can show the tab with an error
  onChange: (key: K) => void;
}

// All four corners are set, so a focused tab keeps them.
const TAB =
  "group inline-flex min-h-11 flex-none cursor-pointer items-center gap-1.5 rounded-[14px_14px_0_0] border-0 bg-rule-soft px-5 pt-2.5 pb-3 [font-family:inherit] text-[0.95rem] leading-[inherit] font-extrabold text-ink-soft transition-[background-color] hover:not-aria-selected:bg-rule aria-selected:bg-paper aria-selected:text-ink max-sm:px-3 max-sm:pt-[9px] max-sm:pb-2.5 max-sm:text-[0.88rem]";

export function EditTabs<K extends string>({ tabs, current, onChange: setCurrent }: Props<K>) {
  const id = useId();
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  function onKeyDown(e: KeyboardEvent, i: number) {
    const last = tabs.length - 1;
    const next = { ArrowRight: i === last ? 0 : i + 1, ArrowLeft: i === 0 ? last : i - 1, Home: 0, End: last }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    setCurrent(tabs[next].key);
    buttons.current[next]?.focus();
  }

  return (
    <div>
      {/* Tabs like the dividers of a ring binder, sticking up from the paper. */}
      <div
        role="tablist"
        aria-label="Parts of the lesson"
        className="flex [scrollbar-width:none] gap-1.5 overflow-x-auto px-4.5 max-sm:gap-1 max-sm:px-1.5"
      >
        {tabs.map((t, i) => (
          <button
            key={t.key}
            ref={(el) => {
              buttons.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`${id}-tab-${t.key}`}
            aria-selected={t.key === current}
            aria-controls={`${id}-panel-${t.key}`}
            tabIndex={t.key === current ? 0 : -1}
            className={TAB}
            onClick={() => setCurrent(t.key)}
            onKeyDown={(e) => onKeyDown(e, i)}
          >
            {t.label}
            {t.count !== undefined && (
              <span className="inline-grid h-5 min-w-5.5 place-items-center rounded-pill bg-blue-tint px-1.5 text-[0.78rem] text-blue-ink group-aria-selected:bg-blue group-aria-selected:text-on-blue">
                <span className="visually-hidden"> (</span>
                {t.count}
                <span className="visually-hidden">)</span>
              </span>
            )}
          </button>
        ))}
      </div>
      {tabs.map((t) => (
        <div
          key={t.key}
          role="tabpanel"
          id={`${id}-panel-${t.key}`}
          aria-labelledby={`${id}-tab-${t.key}`}
          hidden={t.key !== current}
          className="rounded-(--radius) bg-paper p-(--pad) shadow-paper"
        >
          {t.panel}
        </div>
      ))}
    </div>
  );
}

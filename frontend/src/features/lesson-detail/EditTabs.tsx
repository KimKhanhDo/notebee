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
    <div className="edit-tabs">
      <div role="tablist" aria-label="Parts of the lesson" className="edit-tabs__list">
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
            className="edit-tabs__tab"
            onClick={() => setCurrent(t.key)}
            onKeyDown={(e) => onKeyDown(e, i)}
          >
            {t.label}
            {t.count !== undefined && (
              <span className="edit-tabs__count">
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
          className="paper-block edit-tabs__panel"
        >
          {t.panel}
        </div>
      ))}
    </div>
  );
}

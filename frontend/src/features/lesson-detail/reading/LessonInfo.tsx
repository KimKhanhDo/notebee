import { Icon } from "../../../components/Icon";
import { LevelTag } from "../../../components/LevelTag";
import { sourceDisplay } from "./sourceDisplay";
import type { Lesson } from "../../../types";

// No dot on a phone: a wrapped source began its line with a lone dot.
const TEXT = "text-ink-soft max-sm:basis-full sm:before:mr-1.5 sm:before:ml-0.5 sm:before:content-['·']";

export function LessonInfo({ lesson }: { lesson: Lesson }) {
  const source = sourceDisplay(lesson.source, lesson.link);
  return (
    <ul className="flex flex-wrap items-center gap-1.5 text-sm" aria-label="Lesson info">
      <li>
        <LevelTag level={lesson.level} className="text-[0.78rem]" />
      </li>
      {lesson.topics.map((t) => (
        <li
          key={t.id}
          className="inline-flex items-center rounded-pill bg-blue-tint px-3 py-[3px] text-[0.78rem] font-bold text-blue-ink"
        >
          {t.name}
        </li>
      ))}
      {/* A line break on a phone. */}
      {(lesson.series || source || lesson.sharedBy) && (
        <li className="hidden max-sm:block max-sm:h-0 max-sm:basis-full" aria-hidden="true" />
      )}
      {lesson.series && <li className={TEXT}>{lesson.series}</li>}
      {source && (
        <li className={TEXT}>
          {source.href ? (
            <a className="font-bold" href={source.href} target="_blank" rel="noreferrer">
              {source.text}
            </a>
          ) : (
            source.text
          )}
        </li>
      )}
      {lesson.sharedBy && (
        <li className={TEXT}>
          <span className="font-bold text-blue-ink [&_svg]:mr-1.5 [&_svg]:inline [&_svg]:size-[15px] [&_svg]:align-[-2px]">
            <Icon name="link" />
            Shared by {lesson.sharedBy}
          </span>
        </li>
      )}
    </ul>
  );
}

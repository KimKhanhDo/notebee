import { TitleField } from "../../components/Field";
import { LessonInfoFields } from "../../components/LessonInfoFields";
import { LevelField } from "../../components/LevelField";
import type { LessonInfoDraft } from "../../lib/lessonInfo";

interface Props {
  id: string;
  info: LessonInfoDraft;
  withLink: boolean; // the page can fill in what is left empty, the title included
  onChange: (info: LessonInfoDraft) => void;
}

export function InfoSection({ id, info, withLink, onChange }: Props) {
  return (
    <>
      <div
        className={`mt-5 grid items-start gap-4 max-sm:grid-cols-1 ${withLink ? "grid-cols-[auto]" : "grid-cols-[minmax(0,1fr)_auto]"}`}
      >
        {!withLink && (
          <TitleField
            id={`${id}-title`}
            value={info.title}
            required
            onChange={(title) => onChange({ ...info, title })}
          />
        )}
        <LevelField level={info.level} onChange={(level) => onChange({ ...info, level })} />
      </div>

      <section className="mt-6 pt-5 [border-top:1px_dashed_var(--rule)]" aria-labelledby={`${id}-info`}>
        <div className="mb-3.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h2 id={`${id}-info`} className="text-base font-black">
            Lesson info
          </h2>
          <p className="text-[0.85rem] font-semibold text-ink-soft">
            {withLink ? "Optional: left empty, it is filled in from the page" : "Optional"}
          </p>
        </div>
        <LessonInfoFields
          draft={info}
          onChange={onChange}
          errors={{}}
          showLevel={false}
          showTitle={withLink}
          titleRequired={false}
        />
      </section>
    </>
  );
}

// Lesson info fields, shared by S3 edit mode and the S2 form. A needed field has a star after its
// name; the others carry no "(optional)": S2 says it once, above the group.
import { useId } from "react";
import { useSeries } from "../api/queries";
import { FieldError, TextInput } from "./TextFields";
import { Field, TitleField } from "./Field";
import { MAX_DESCRIPTION } from "../constants/limits";
import type { InfoErrors, LessonInfoDraft } from "../lib/lessonInfo";
import { LevelField } from "./LevelField";
import { TopicPicker } from "./TopicPicker";

interface Props {
  draft: LessonInfoDraft;
  onChange: (draft: LessonInfoDraft) => void;
  errors: InfoErrors;
  showLevel?: boolean; // false on S2, where the level sits beside the link
  showTitle?: boolean; // false on S2 with another way, where the title sits beside the level
  titleRequired?: boolean; // false on S2 with a link: the app reads the title from the page
}

// Series and Source share a line, but not on a phone.
const HALF = "sm:col-auto!";

export function LessonInfoFields({
  draft,
  onChange,
  errors,
  showLevel = true,
  showTitle = true,
  titleRequired = true,
}: Props) {
  const id = useId();
  const series = useSeries();
  const set = <K extends keyof LessonInfoDraft>(key: K, value: LessonInfoDraft[K]) =>
    onChange({ ...draft, [key]: value });
  const describe = (key: string, hasNote: boolean) => (hasNote ? `${id}-${key}-note` : undefined);

  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-4.5 *:col-span-full">
      {showTitle && (
        <TitleField
          id={`${id}-title`}
          value={draft.title}
          required={titleRequired}
          error={errors.title}
          onChange={(title) => set("title", title)}
        />
      )}

      <Field id={`${id}-description`} label="Description" note="one sentence">
        <TextInput
          id={`${id}-description`}
          value={draft.description}
          maxLength={MAX_DESCRIPTION}
          onChange={(e) => set("description", e.target.value)}
          aria-invalid={!!errors.description}
          aria-describedby={`${describe("description", true)} ${id}-description-count`}
        />
        <span id={`${id}-description-count`} className="self-end text-[0.8125rem] font-semibold text-ink-soft">
          {draft.description.length} / {MAX_DESCRIPTION}
        </span>
        {errors.description && <FieldError>{errors.description}</FieldError>}
      </Field>

      {showLevel && <LevelField level={draft.level} onChange={(level) => set("level", level)} error={errors.level} />}

      <TopicPicker chosen={draft.topicNames} onChange={(names) => set("topicNames", names)} error={errors.topics} />

      <Field id={`${id}-series`} label="Series" className={HALF}>
        <TextInput
          id={`${id}-series`}
          value={draft.series}
          list={`${id}-series-list`}
          onChange={(e) => set("series", e.target.value)}
        />
        <datalist id={`${id}-series-list`}>
          {series.data?.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
      </Field>

      <Field id={`${id}-source`} label="Source" note="a name or a link" className={HALF}>
        <TextInput
          id={`${id}-source`}
          value={draft.source}
          placeholder="e.g. BBC Learning English"
          aria-describedby={describe("source", true)}
          onChange={(e) => set("source", e.target.value)}
        />
      </Field>

      <Field id={`${id}-media`} label="Media link" note="YouTube or mp3">
        <TextInput
          id={`${id}-media`}
          type="url"
          value={draft.mediaUrl}
          aria-describedby={describe("media", true)}
          onChange={(e) => set("mediaUrl", e.target.value)}
        />
      </Field>
    </div>
  );
}

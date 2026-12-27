// Lesson info fields, shared by S3 edit mode and the S2 form. A needed field has a star after its
// name; the others carry no "(optional)": S2 says it once, above the group.
import { useId, useRef, useState, type ReactNode } from "react";
import { useSeries, useTopics } from "../../api/queries";
import { LEVELS } from "../../lib/lesson";
import { addTopic, MAX_DESCRIPTION, MAX_TOPICS, type InfoErrors, type LessonInfoDraft } from "./info";
import "./lesson-form.css";

interface Props {
  draft: LessonInfoDraft;
  onChange: (draft: LessonInfoDraft) => void;
  errors: InfoErrors;
  showLevel?: boolean; // false on S2, where the level sits beside the link
  showTitle?: boolean; // false on S2 with another way, where the title sits beside the level
  titleRequired?: boolean; // false on S2 with a link: the app reads the title from the page
}

// The star after a needed field's name. Hidden from screen readers, which hear "required" instead.
export function RequiredStar() {
  return (
    <span className="required-star" aria-hidden="true">
      *
    </span>
  );
}

interface FieldProps {
  id: string;
  label: string;
  required?: boolean;
  note?: string; // a short note beside the name, e.g. "a name or a link"
  className?: string;
  children: ReactNode;
}

// A field's name (with its star or note) above the box. The box takes the id and, when there is a note, aria-describedby `${id}-note`.
export function Field({ id, label, required, note, className, children }: FieldProps) {
  return (
    <div className={className ? `lesson-info-field ${className}` : "lesson-info-field"}>
      <div className="lesson-info-field__head">
        <label htmlFor={id}>
          {label}
          {required && <RequiredStar />}
        </label>
        {note && (
          <span id={`${id}-note`} className="field-note">
            {note}
          </span>
        )}
      </div>
      {children}
    </div>
  );
}

interface LevelProps {
  level: LessonInfoDraft["level"];
  onChange: (level: LessonInfoDraft["level"]) => void;
  error?: string;
}

// Level as three choices side by side. Radios underneath: Tab reaches the group, the arrow keys choose.
export function LevelField({ level, onChange, error }: LevelProps) {
  const name = useId();
  return (
    <fieldset className="level-switch" aria-invalid={!!error || undefined}>
      <legend>
        Level
        <RequiredStar />
      </legend>
      <div className="level-switch__options">
        {LEVELS.map((l) => (
          <label key={l.value} className="level-switch__option">
            <input
              type="radio"
              name={name}
              value={l.value}
              checked={level === l.value}
              required
              onChange={() => onChange(l.value)}
            />
            <span>{l.label}</span>
          </label>
        ))}
      </div>
      {error && <span className="field-error">{error}</span>}
    </fieldset>
  );
}

export function LessonInfoFields({
  draft,
  onChange,
  errors,
  showLevel = true,
  showTitle = true,
  titleRequired = true,
}: Props) {
  const id = useId();
  const topics = useTopics();
  const series = useSeries();
  const [newTopic, setNewTopic] = useState("");
  const [addingTopic, setAddingTopic] = useState(false);
  const newTopicBox = useRef<HTMLInputElement>(null);
  const set = <K extends keyof LessonInfoDraft>(key: K, value: LessonInfoDraft[K]) =>
    onChange({ ...draft, [key]: value });

  // Existing topics plus any ticked here that are not saved yet.
  const lower = (s: string) => s.toLowerCase();
  const existing = topics.data?.map((t) => t.name) ?? [];
  const names = [...existing, ...draft.topicNames.filter((n) => !existing.some((e) => lower(e) === lower(n)))];
  const isTicked = (n: string) => draft.topicNames.some((t) => lower(t) === lower(n));
  const full = draft.topicNames.length >= MAX_TOPICS;
  const ticked = draft.topicNames.length;
  const toggle = (n: string) =>
    set(
      "topicNames",
      isTicked(n) ? draft.topicNames.filter((t) => lower(t) !== lower(n)) : addTopic(draft.topicNames, n),
    );
  const addNew = () => {
    set("topicNames", addTopic(draft.topicNames, newTopic));
    setNewTopic("");
  };
  const describe = (key: string, hasNote: boolean) => (hasNote ? `${id}-${key}-note` : undefined);

  return (
    <div className="lesson-info-fields">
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
        <input
          id={`${id}-description`}
          value={draft.description}
          maxLength={MAX_DESCRIPTION}
          onChange={(e) => set("description", e.target.value)}
          aria-invalid={!!errors.description}
          aria-describedby={`${describe("description", true)} ${id}-description-count`}
        />
        <span id={`${id}-description-count`} className="field-hint">
          {draft.description.length} / {MAX_DESCRIPTION}
        </span>
        {errors.description && <span className="field-error">{errors.description}</span>}
      </Field>

      {showLevel && <LevelField level={draft.level} onChange={(level) => set("level", level)} error={errors.level} />}

      <fieldset className="topic-picker">
        <legend>
          Topics <span className="field-note">{ticked ? `${ticked} of ${MAX_TOPICS}` : `up to ${MAX_TOPICS}`}</span>
        </legend>
        {names.map((n) => (
          <label key={n} className="checkbox">
            <input type="checkbox" checked={isTicked(n)} disabled={!isTicked(n) && full} onChange={() => toggle(n)} />
            {n}
          </label>
        ))}
        {!addingTopic && (
          <button
            type="button"
            className="topic-picker__add"
            disabled={full}
            onClick={() => {
              setAddingTopic(true);
              requestAnimationFrame(() => newTopicBox.current?.focus());
            }}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
            New topic
          </button>
        )}
        {addingTopic && (
          <div className="topic-picker__new">
            <input
              ref={newTopicBox}
              aria-label="New topic"
              placeholder="New topic"
              value={newTopic}
              disabled={full}
              onChange={(e) => setNewTopic(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addNew();
                }
              }}
            />
            <button type="button" onClick={addNew} disabled={full || !newTopic.trim()}>
              Add topic
            </button>
          </div>
        )}
        {errors.topics && <span className="field-error">{errors.topics}</span>}
      </fieldset>

      <Field id={`${id}-series`} label="Series" className="lesson-info-fields__half">
        <input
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

      <Field id={`${id}-source`} label="Source" note="a name or a link" className="lesson-info-fields__half">
        <input
          id={`${id}-source`}
          value={draft.source}
          placeholder="e.g. BBC Learning English"
          aria-describedby={describe("source", true)}
          onChange={(e) => set("source", e.target.value)}
        />
      </Field>

      <Field id={`${id}-media`} label="Media link" note="YouTube or mp3">
        <input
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

interface TitleProps {
  id: string;
  value: string;
  required: boolean;
  error?: string;
  onChange: (title: string) => void;
}

// The title: inside the lesson info, or on S2 with another way beside the level, where it is needed.
export function TitleField({ id, value, required, error, onChange }: TitleProps) {
  return (
    <Field id={id} label="Title" required={required}>
      <input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={!!error}
        required={required}
      />
      {error && <span className="field-error">{error}</span>}
    </Field>
  );
}

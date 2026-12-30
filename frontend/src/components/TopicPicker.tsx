// Topics as tick boxes in even columns, with "New topic" to type one that is not there yet (S2-AC3, S2-AC4).
import { useRef, useState } from "react";
import { useTopics } from "../api/queries";
import { FieldError, TextInput } from "./TextFields";
import { FieldNote } from "./Field";
import { MAX_TOPICS } from "../constants/limits";
import { addTopic } from "../lib/lessonInfo";

// Our own tick box: 16px with a thin line; ticked, it fills blue and a thin white tick grows in. The
// tick is nudged up so its middle sits in the middle of the box.
const TICK_BOX =
  "m-0 grid size-4 flex-none cursor-pointer appearance-none place-items-center rounded-[5px] border border-ink-soft bg-paper transition-[background-color,border-color] after:-mt-[0.5px] after:h-[3.5px] after:w-[7px] after:[border-bottom:1.75px_solid_var(--on-blue)] after:[border-left:1.75px_solid_var(--on-blue)] after:[transform:rotate(-45deg)_scale(0)] after:transition-[transform] checked:border-blue checked:bg-blue checked:after:[transform:rotate(-45deg)_scale(1)] disabled:cursor-not-allowed";

interface Props {
  chosen: string[];
  onChange: (chosen: string[]) => void;
  error?: string;
}

export function TopicPicker({ chosen, onChange, error }: Props) {
  const topics = useTopics();
  const [newTopic, setNewTopic] = useState("");
  const [addingTopic, setAddingTopic] = useState(false);
  const newTopicBox = useRef<HTMLInputElement>(null);

  // Existing topics plus any ticked here that are not saved yet.
  const lower = (s: string) => s.toLowerCase();
  const existing = topics.data?.map((t) => t.name) ?? [];
  const names = [...existing, ...chosen.filter((n) => !existing.some((e) => lower(e) === lower(n)))];
  const isTicked = (n: string) => chosen.some((t) => lower(t) === lower(n));
  const full = chosen.length >= MAX_TOPICS;
  const toggle = (n: string) =>
    onChange(isTicked(n) ? chosen.filter((t) => lower(t) !== lower(n)) : addTopic(chosen, n));
  const addNew = () => {
    onChange(addTopic(chosen, newTopic));
    setNewTopic("");
  };

  return (
    <fieldset className="m-0 grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-x-5 gap-y-0.5 border-0 p-0">
      <legend className="mb-2 p-0 text-[0.88rem] font-extrabold">
        Topics <FieldNote>{chosen.length ? `${chosen.length} of ${MAX_TOPICS}` : `up to ${MAX_TOPICS}`}</FieldNote>
      </legend>
      {names.map((n) => (
        // Ticked, only the colour changes: a bolder weight would widen the word and make it jump.
        <label
          key={n}
          className="inline-flex min-h-9 cursor-pointer items-center gap-[9px] text-[0.93rem] font-semibold has-checked:text-blue-ink has-disabled:cursor-not-allowed has-disabled:opacity-45"
        >
          <input
            className={TICK_BOX}
            type="checkbox"
            checked={isTicked(n)}
            disabled={!isTicked(n) && full}
            onChange={() => toggle(n)}
          />
          {n}
        </label>
      ))}
      {!addingTopic && (
        <button
          type="button"
          className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 border-0 bg-transparent p-0 [font-family:inherit] text-[0.93rem] leading-[inherit] font-extrabold text-blue-ink disabled:cursor-not-allowed disabled:opacity-45 [&_svg]:size-[15px]"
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
        <div className="col-span-full mt-1 flex max-w-112 gap-2">
          <TextInput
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
          <button
            type="button"
            className="min-h-11 flex-none cursor-pointer rounded-sm border-0 bg-paper px-4.5 py-2 [font-family:inherit] text-[length:inherit] leading-[inherit] font-bold text-blue-ink shadow-[inset_0_0_0_1.5px_var(--rule)] disabled:cursor-not-allowed disabled:opacity-50"
            onClick={addNew}
            disabled={full || !newTopic.trim()}
          >
            Add topic
          </button>
        </div>
      )}
      {error && <FieldError>{error}</FieldError>}
    </fieldset>
  );
}

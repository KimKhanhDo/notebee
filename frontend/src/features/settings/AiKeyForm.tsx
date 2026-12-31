import { useEffect, useId, useRef, useState, type SubmitEvent } from "react";
import { ApiError } from "../../api/http";
import { Button } from "../../components/Button";
import { Field } from "../../components/Field";
import { Icon } from "../../components/Icon";
import { TextInput } from "../../components/TextFields";
import { KeyPlan } from "./KeyPlan";
import { useSaveAiKey } from "./useAiKey";

interface Props {
  freeLessonsPerDay: number;
  focusField: boolean;
  onSaved: () => void;
}

export function AiKeyForm({ freeLessonsPerDay, focusField, onSaved }: Props) {
  const [key, setKey] = useState("");
  const field = useRef<HTMLInputElement>(null);
  const save = useSaveAiKey(onSaved, () => field.current?.focus());
  const refused = save.error instanceof ApiError && save.error.code === "AI_KEY_NOT_WORKING";
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;

  useEffect(() => {
    if (focusField) field.current?.focus();
  }, [focusField]);

  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    save.mutate(key.trim());
  };

  return (
    <>
      <KeyPlan>
        Without a key you get <b className="text-ink">{freeLessonsPerDay} new lessons a day</b> for free. With your own
        key there is no daily limit: you pay Anthropic for what you use.
      </KeyPlan>
      {/* A disabled submit button stops Enter too. */}
      <form onSubmit={submit}>
        <Field id={id} label="Claude API key">
          <div className="flex gap-2.5 max-md:flex-col">
            <TextInput
              id={id}
              className="font-mono"
              value={key}
              onChange={(e) => {
                setKey(e.target.value);
                save.reset();
              }}
              readOnly={save.isPending}
              placeholder="Paste your key, e.g. sk-ant-..."
              autoComplete="off"
              spellCheck={false}
              aria-invalid={refused}
              aria-describedby={save.isError ? `${errorId} ${hintId}` : hintId}
              ref={field}
            />
            <Button type="submit" className="min-w-28 flex-none text-base" disabled={!key.trim() || save.isPending}>
              {save.isPending ? "Testing..." : "Test key"}
            </Button>
          </div>
        </Field>
      </form>
      <p id={hintId} className="mt-2 text-sm text-ink-soft">
        Make a key at{" "}
        <a className="font-bold text-blue-ink" href="https://console.anthropic.com" target="_blank" rel="noreferrer">
          console.anthropic.com
        </a>
        . Test key checks it with Anthropic and saves it.
      </p>
      {save.isError && (
        <p
          id={errorId}
          role="alert"
          className="mt-2.5 flex items-start gap-2 text-sm font-bold text-red-pen [&_svg]:size-4.5 [&_svg]:flex-none"
        >
          <Icon name="alert" />
          {refused
            ? "This key did not work. Check that you copied all of it, then test it again."
            : "We could not check this key right now. Try again in a moment."}
        </p>
      )}
    </>
  );
}

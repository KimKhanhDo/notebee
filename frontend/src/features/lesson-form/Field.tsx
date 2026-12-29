// One field of a lesson form: its name above the box, with a star when it is needed.
import type { ReactNode } from "react";
import { FieldError, TextInput } from "../../components/TextFields";

// The star after a needed field's name. Hidden from screen readers, which hear "required" instead.
export function RequiredStar() {
  return (
    <span className="ml-0.5" aria-hidden="true">
      *
    </span>
  );
}

// A short note beside a field's name, e.g. "a name or a link".
export function FieldNote({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <span id={id} className="ml-1.5 text-[0.82rem] font-semibold text-ink-soft">
      {children}
    </span>
  );
}

interface FieldProps {
  id: string;
  label: string;
  required?: boolean;
  note?: string;
  className?: string;
  children: ReactNode;
}

// The box takes the id and, when there is a note, aria-describedby `${id}-note`.
export function Field({ id, label, required, note, className = "", children }: FieldProps) {
  return (
    <div className={`flex flex-col gap-1.5 text-[0.88rem] font-extrabold ${className}`}>
      <div className="flex flex-wrap items-baseline">
        <label htmlFor={id}>
          {label}
          {required && <RequiredStar />}
        </label>
        {note && <FieldNote id={`${id}-note`}>{note}</FieldNote>}
      </div>
      {children}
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
      <TextInput
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={!!error}
        required={required}
      />
      {error && <FieldError>{error}</FieldError>}
    </Field>
  );
}

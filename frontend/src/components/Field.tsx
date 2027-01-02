import type { ReactNode } from "react";
import { FieldError, TextInput } from "./TextFields";
import { MAX_TITLE } from "../constants/limits";

// Hidden from screen readers, which hear "required" from the box instead.
export function RequiredStar() {
  return (
    <span className="ml-0.5" aria-hidden="true">
      *
    </span>
  );
}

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

// `children` carries `id` and, when there is a note, aria-describedby `${id}-note`.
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

export function TitleField({ id, value, required, error, onChange }: TitleProps) {
  return (
    <Field id={id} label="Title" required={required}>
      <TextInput
        id={id}
        value={value}
        maxLength={MAX_TITLE}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={!!error}
        required={required}
      />
      {error && <FieldError>{error}</FieldError>}
    </Field>
  );
}

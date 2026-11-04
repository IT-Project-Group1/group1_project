import type { InputHTMLAttributes } from "react";

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "id"> {
  id: string;
  label: string;
  hint?: string;
  error?: string;
}

/** Labelled text input. The label is required: unlabelled inputs fail accessibility. */
export function Input({ id, label, hint, error, className, ...rest }: InputProps) {
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(" ") || undefined;
  return (
    <div className="oc-field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        className={["oc-input", className].filter(Boolean).join(" ")}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        {...rest}
      />
      {hint ? (
        <span id={`${id}-hint`} className="oc-hint">
          {hint}
        </span>
      ) : null}
      {error ? (
        <span id={`${id}-error`} role="alert" className="oc-hint">
          {error}
        </span>
      ) : null}
    </div>
  );
}

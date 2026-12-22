import { NoticeIcon } from "./notice-icon";

interface FieldProps {
  id: string;
  label: string;
  type: "text" | "email" | "password";
  autoComplete: string;
  defaultValue?: string;
  hint?: string;
  error?: string;
  /** Focus lands on the first field with an error (rule E3). */
  focus?: boolean;
}

export function Field({ id, label, type, autoComplete, defaultValue, hint, error, focus }: FieldProps) {
  const describedBy = error || hint ? `${id}-d` : undefined;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        name={id}
        type={type}
        autoComplete={autoComplete}
        spellCheck={type === "text" ? undefined : false}
        defaultValue={defaultValue}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        autoFocus={focus}
        required
      />
      {error ? (
        <p className="err" id={describedBy} role="alert">
          <NoticeIcon />
          <span>{error}</span>
        </p>
      ) : hint ? (
        <p className="hint" id={describedBy}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}

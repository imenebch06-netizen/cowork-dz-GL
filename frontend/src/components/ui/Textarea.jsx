import { useId } from "react";

export default function Textarea({
  label,
  error,
  hint,
  className = "",
  id,
  rows = 3,
  ...props
}) {
  const generatedId = useId();
  const textareaId = id ?? generatedId;
  const describedBy = error
    ? `${textareaId}-error`
    : hint
      ? `${textareaId}-hint`
      : undefined;

  return (
    <div className={className}>
      {label && (
        <label
          htmlFor={textareaId}
          className="mb-1.5 block text-sm font-medium text-body"
        >
          {label}
        </label>
      )}

      <textarea
        id={textareaId}
        rows={rows}
        aria-invalid={error ? "true" : undefined}
        aria-describedby={describedBy}
        className={[
          "w-full rounded-control border bg-surface px-3.5 py-3 text-sm text-body",
          "placeholder:text-subtle transition duration-150",
          "focus:outline-none focus:ring-2 focus:ring-ink/15 focus:border-ink/40",
          error ? "border-danger/50" : "border-line hover:border-line-strong",
        ].join(" ")}
        {...props}
      />

      {error && (
        <p id={`${textareaId}-error`} className="mt-1.5 text-xs text-danger">
          {error}
        </p>
      )}
      {!error && hint && (
        <p id={`${textareaId}-hint`} className="mt-1.5 text-xs text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

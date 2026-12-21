import { useId } from "react";

export default function Select({
  label,
  error,
  hint,
  className = "",
  id,
  children,
  ...props
}) {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  const describedBy = error
    ? `${selectId}-error`
    : hint
      ? `${selectId}-hint`
      : undefined;

  return (
    <div className={className}>
      {label && (
        <label
          htmlFor={selectId}
          className="mb-1.5 block text-sm font-medium text-body"
        >
          {label}
        </label>
      )}

      <select
        id={selectId}
        aria-invalid={error ? "true" : undefined}
        aria-describedby={describedBy}
        className={[
          "h-11 w-full rounded-control border bg-surface px-3.5 text-sm text-body",
          "transition duration-150 focus:outline-none focus:ring-2 focus:ring-ink/15 focus:border-ink/40",
          error ? "border-danger/50" : "border-line hover:border-line-strong",
        ].join(" ")}
        {...props}
      >
        {children}
      </select>

      {error && (
        <p id={`${selectId}-error`} className="mt-1.5 text-xs text-danger">
          {error}
        </p>
      )}
      {!error && hint && (
        <p id={`${selectId}-hint`} className="mt-1.5 text-xs text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

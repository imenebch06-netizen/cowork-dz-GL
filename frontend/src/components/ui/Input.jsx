import { useId } from "react";

export default function Input({
  label,
  error,
  hint,
  icon: Icon,
  className = "",
  id,
  ...props
}) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const describedBy = error
    ? `${inputId}-error`
    : hint
      ? `${inputId}-hint`
      : undefined;

  return (
    <div className={className}>
      {label && (
        <label
          htmlFor={inputId}
          className="mb-1.5 block text-sm font-medium text-body"
        >
          {label}
        </label>
      )}

      <div className="relative">
        {Icon && (
          <Icon
            size={16}
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-subtle"
          />
        )}
        <input
          id={inputId}
          aria-invalid={error ? "true" : undefined}
          aria-describedby={describedBy}
          className={[
            "w-full rounded-control border bg-surface text-sm text-body",
            "placeholder:text-subtle transition duration-150",
            "focus:outline-none focus:ring-2 focus:ring-ink/15 focus:border-ink/40",
            error ? "border-danger/50" : "border-line hover:border-line-strong",
            Icon ? "h-11 pl-10 pr-3.5" : "h-11 px-3.5",
          ].join(" ")}
          {...props}
        />
      </div>

      {error && (
        <p id={`${inputId}-error`} className="mt-1.5 text-xs text-danger">
          {error}
        </p>
      )}
      {!error && hint && (
        <p id={`${inputId}-hint`} className="mt-1.5 text-xs text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

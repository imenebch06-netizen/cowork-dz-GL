import { useId } from "react";

export default function FileInput({
  label,
  error,
  hint,
  accept,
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

      <input
        id={inputId}
        type="file"
        accept={accept}
        aria-invalid={error ? "true" : undefined}
        aria-describedby={describedBy}
        className={[
          "block w-full rounded-control border bg-surface text-sm text-muted",
          "file:mr-3 file:cursor-pointer file:rounded-full file:border file:border-line file:bg-canvas-soft",
          "file:px-4 file:py-2 file:text-sm file:font-medium file:text-ink",
          "transition duration-150 hover:file:border-line-strong",
          "focus:outline-none focus:ring-2 focus:ring-ink/15",
          error ? "border-danger/50" : "border-line",
        ].join(" ")}
        {...props}
      />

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

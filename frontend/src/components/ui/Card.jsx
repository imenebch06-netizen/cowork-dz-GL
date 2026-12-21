export default function Card({
  interactive = false,
  padded = true,
  className = "",
  ...props
}) {
  return (
    <div
      className={[
        "rounded-card border border-line bg-surface shadow-card",
        padded ? "p-6" : "",
        interactive
          ? "transition duration-200 ease-out hover:-translate-y-0.5 hover:border-line-strong hover:shadow-raised"
          : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    />
  );
}

export function CardHeader({ title, description, action, className = "" }) {
  return (
    <div
      className={`flex flex-wrap items-start justify-between gap-3 ${className}`}
    >
      <div>
        <h2 className="font-display text-base font-semibold text-ink">
          {title}
        </h2>
        {description && (
          <p className="mt-1 text-sm leading-relaxed text-muted">
            {description}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}

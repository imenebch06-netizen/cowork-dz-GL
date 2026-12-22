import Card from "./Card";

export default function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  className = "",
}) {
  return (
    <Card className={`flex items-start justify-between gap-3 ${className}`}>
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">
          {label}
        </p>
        <p className="mt-2 font-display text-2xl font-bold text-ink">{value}</p>
        {hint && (
          <p className="mt-1 text-xs leading-relaxed text-muted">{hint}</p>
        )}
      </div>
      {Icon && (
        <span className="flex size-10 shrink-0 items-center justify-center rounded-control border border-line bg-canvas-soft text-ink">
          <Icon size={18} aria-hidden="true" />
        </span>
      )}
    </Card>
  );
}

export default function Spinner({
  label = "Chargement…",
  className = "",
  size = 24,
}) {
  return (
    <div
      className={`flex items-center justify-center gap-3 py-8 ${className}`}
      role="status"
    >
      <span
        className="animate-spin rounded-full border-2 border-line border-t-ink"
        style={{ width: size, height: size }}
        aria-hidden="true"
      />
      <span className="text-sm text-muted">{label}</span>
    </div>
  );
}

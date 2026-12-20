export default function Spinner({ label = "Chargement…", className = "" }) {
  return (
    <div
      className={`flex items-center justify-center gap-3 py-10 ${className}`}
      role="status"
    >
      <span
        className="size-8 animate-spin rounded-full border-[3px] border-slate-200 border-t-brand-600 border-r-brand-500"
        aria-hidden="true"
      />
      <span className="text-sm font-medium text-slate-600">{label}</span>
    </div>
  );
}

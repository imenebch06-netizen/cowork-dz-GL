const VARIANTS = {
  neutral: "bg-canvas-soft text-muted border-line",
  ink: "bg-ink text-white border-ink",
  sand: "bg-sand-soft text-sand-deep border-sand/40",
  success: "bg-success-soft text-success border-success/25",
  warning: "bg-warning-soft text-warning border-warning/25",
  danger: "bg-danger-soft text-danger border-danger/25",
  info: "bg-info-soft text-info border-info/25",
};

export default function Badge({
  variant = "neutral",
  className = "",
  children,
  ...props
}) {
  return (
    <span
      className={[
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5",
        "text-xs font-medium leading-5",
        VARIANTS[variant] ?? VARIANTS.neutral,
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    >
      {children}
    </span>
  );
}

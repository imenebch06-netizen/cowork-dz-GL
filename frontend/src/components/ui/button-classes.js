const VARIANTS = {
  primary:
    "bg-ink text-white hover:bg-ink-soft border border-ink hover:border-ink-soft",
  secondary:
    "bg-surface text-ink border border-line hover:border-line-strong hover:bg-canvas-soft",
  sand: "bg-sand-soft text-ink border border-sand/40 hover:bg-sand/25",
  ghost:
    "bg-transparent text-muted hover:text-ink hover:bg-surface border border-transparent",
  danger:
    "bg-danger-soft text-danger border border-danger/25 hover:bg-danger/10",
};

const SIZES = {
  sm: "h-9 px-4 text-[0.8125rem]",
  md: "h-11 px-5 text-sm",
  lg: "h-12 px-6 text-[0.9375rem]",
};

const BASE =
  "inline-flex items-center justify-center gap-2 rounded-full font-medium transition duration-200 ease-out select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/25 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:opacity-50 disabled:pointer-events-none";

export function buttonClasses(
  variant = "primary",
  size = "md",
  className = ""
) {
  return [
    BASE,
    VARIANTS[variant] ?? VARIANTS.primary,
    SIZES[size] ?? SIZES.md,
    className,
  ]
    .filter(Boolean)
    .join(" ");
}

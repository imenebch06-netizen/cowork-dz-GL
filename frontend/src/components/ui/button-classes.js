const VARIANTS = {
  primary:
    "bg-forest text-white hover:bg-forest-deep border border-forest hover:border-forest-deep",
  secondary:
    "bg-surface text-coal border border-line hover:border-forest/40 hover:bg-canvas-soft",
  sand: "bg-sand-soft text-coal border border-sand/40 hover:bg-sand/15",
  ghost:
    "bg-transparent text-warm-muted hover:text-coal hover:bg-surface border border-transparent",
  danger:
    "bg-danger-soft text-danger border border-danger/25 hover:bg-danger/10",
};

const SIZES = {
  sm: "h-9 px-4 text-[0.8125rem]",
  md: "h-11 px-5 text-sm",
  lg: "h-12 px-6 text-[0.9375rem]",
};

const BASE =
  "inline-flex items-center justify-center gap-2 rounded-full font-medium transition duration-200 ease-out select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:opacity-50 disabled:pointer-events-none";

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

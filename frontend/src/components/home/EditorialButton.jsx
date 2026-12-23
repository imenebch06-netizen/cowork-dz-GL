import { Link } from "react-router-dom";

const BASE =
  "inline-flex items-center justify-center gap-2 rounded-full font-medium transition duration-200 ease-out select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta focus-visible:ring-offset-2 focus-visible:ring-offset-ivory disabled:pointer-events-none disabled:opacity-50";

const VARIANTS = {
  primary: "bg-forest text-white hover:bg-forest-deep",
  secondary:
    "border border-warm-line bg-transparent text-coal hover:border-forest hover:text-forest",
  quiet: "bg-terracotta-soft text-coal hover:bg-terracotta/15",
};

const SIZES = {
  sm: "h-9 px-4 text-[0.8125rem]",
  md: "h-11 px-5 text-sm",
  lg: "h-12 px-6 text-[0.9375rem]",
};

function classes(variant, size, className) {
  return [
    BASE,
    VARIANTS[variant] ?? VARIANTS.primary,
    SIZES[size] ?? SIZES.md,
    className,
  ]
    .filter(Boolean)
    .join(" ");
}

export function EditorialButton({
  variant = "primary",
  size = "md",
  className = "",
  type = "button",
  ...props
}) {
  return (
    <button
      type={type}
      className={classes(variant, size, className)}
      {...props}
    />
  );
}

export function EditorialButtonLink({
  variant = "primary",
  size = "md",
  className = "",
  ...props
}) {
  return <Link className={classes(variant, size, className)} {...props} />;
}

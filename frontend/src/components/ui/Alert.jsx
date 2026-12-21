import {
  AlertCircle,
  CheckCircle2,
  Info,
  TriangleAlert,
  X,
} from "lucide-react";

const VARIANTS = {
  error: {
    className: "bg-danger-soft border-danger/25 text-danger",
    Icon: AlertCircle,
  },
  success: {
    className: "bg-success-soft border-success/25 text-success",
    Icon: CheckCircle2,
  },
  warning: {
    className: "bg-warning-soft border-warning/30 text-warning",
    Icon: TriangleAlert,
  },
  info: {
    className: "bg-info-soft border-info/25 text-info",
    Icon: Info,
  },
};

export default function Alert({
  variant = "info",
  title,
  children,
  onClose,
  className = "",
  role,
}) {
  const config = VARIANTS[variant] ?? VARIANTS.info;
  const { Icon } = config;

  return (
    <div
      role={role ?? (variant === "error" ? "alert" : "status")}
      className={`flex items-start gap-3 rounded-control border px-4 py-3 text-sm ${config.className} ${className}`}
    >
      <Icon size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
      <div className="flex-1">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={title ? "mt-0.5" : ""}>{children}</div>}
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          className="-mr-1 shrink-0 rounded-full p-1 opacity-60 transition hover:opacity-100"
        >
          <X size={15} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

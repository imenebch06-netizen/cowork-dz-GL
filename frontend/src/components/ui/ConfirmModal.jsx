import { Info, TriangleAlert, X } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import Button from "./Button";

/** Fenêtre de confirmation alignée sur le design du site (remplace window.confirm). */
export default function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = "Confirmer",
  cancelLabel = "Annuler",
  variant = "danger",
  loading = false,
  onConfirm,
  onClose,
}) {
  const titleId = useId();
  const descriptionId = useId();
  const cancelRef = useRef(null);
  const danger = variant === "danger";
  const Icon = danger ? TriangleAlert : Info;

  useEffect(() => {
    if (!open) return undefined;

    cancelRef.current?.focus();

    function handleKeyDown(event) {
      if (event.key === "Escape" && !loading) onClose();
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, loading, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-coal/55 px-4 py-6 backdrop-blur-[2px]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !loading) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        className="anim-home-fade-up w-full max-w-md rounded-card border border-line bg-surface p-6 shadow-float"
      >
        <div className="flex items-start gap-4">
          <span
            className={`flex size-11 shrink-0 items-center justify-center rounded-full ${
              danger
                ? "bg-danger-soft text-danger"
                : "bg-sand-soft text-sand-deep"
            }`}
          >
            <Icon size={20} aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <h2
              id={titleId}
              className="font-display text-lg font-semibold text-ink"
            >
              {title}
            </h2>
            {description && (
              <div
                id={descriptionId}
                className="mt-2 text-sm leading-relaxed text-muted"
              >
                {description}
              </div>
            )}
          </div>
          {!loading && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer"
              className="-mr-1 -mt-1 shrink-0 rounded-full p-1.5 text-muted transition hover:bg-canvas-soft hover:text-ink"
            >
              <X size={17} aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="mt-6 flex flex-wrap justify-end gap-2 border-t border-line pt-4">
          <Button
            ref={cancelRef}
            variant="secondary"
            disabled={loading}
            onClick={onClose}
          >
            {cancelLabel}
          </Button>
          <Button variant={variant} disabled={loading} onClick={onConfirm}>
            {loading ? "Annulation..." : confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

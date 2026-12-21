import { getApiErrorMessage, getErrorKind } from "../../api/errors";
import Alert from "./Alert";

/**
 * Affiche une erreur Axios (ou un message déjà traduit) avec la bonne
 * variante : 403 → accès refusé, 409 → conflit, 400 → validation,
 * timeout/réseau → indisponibilité de l'API.
 */
export default function ErrorBanner({
  error,
  message,
  className = "",
  onRetry,
}) {
  if (!error && !message) return null;

  const kind = error ? getErrorKind(error) : "unknown";
  const text = message ?? getApiErrorMessage(error);

  const variant =
    kind === "forbidden"
      ? "warning"
      : kind === "network" || kind === "cold-start"
        ? "warning"
        : kind === "conflict" || kind === "validation"
          ? "error"
          : "error";

  const title =
    kind === "forbidden"
      ? "Accès refusé"
      : kind === "conflict"
        ? "Conflit"
        : kind === "validation"
          ? "Vérifiez les informations saisies"
          : kind === "network" || kind === "cold-start"
            ? "API indisponible"
            : "Une erreur est survenue";

  return (
    <Alert variant={variant} title={title} className={className}>
      <span>{text}</span>
      {onRetry && kind !== "forbidden" && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-2 block text-xs font-semibold underline underline-offset-2"
        >
          Réessayer
        </button>
      )}
    </Alert>
  );
}

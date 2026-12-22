import Badge from "./Badge";

/** Statuts de réservation → variante de Badge (API : EN_ATTENTE, CONFIRMEE,
 *  ANNULEE, TERMINEE). Les libellés restent en français. */
const STATUSES = {
  A_VENIR: { label: "À venir", variant: "info" },
  EN_COURS: { label: "En cours", variant: "success" },
  EN_ATTENTE: { label: "En attente", variant: "warning" },
  EN_ATTENTE_CONFIRMATION: { label: "En attente", variant: "warning" },
  CONFIRMEE: { label: "Confirmée", variant: "success" },
  ANNULEE: { label: "Annulée", variant: "danger" },
  REFUSEE: { label: "Refusée", variant: "danger" },
  TERMINEE: { label: "Terminée", variant: "neutral" },
  APPROUVEE: { label: "Approuvée", variant: "success" },
  EN_ATTENTE_TRAITEMENT: { label: "En attente", variant: "warning" },
};

export default function StatusBadge({ status, className = "" }) {
  const config = STATUSES[status] ?? {
    label: status ?? "—",
    variant: "neutral",
  };

  return (
    <Badge variant={config.variant} className={className}>
      {config.label}
    </Badge>
  );
}

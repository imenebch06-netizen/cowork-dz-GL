const FORMAT_DATE = new Intl.DateTimeFormat("fr-DZ", {
  dateStyle: "medium",
  timeZone: "Africa/Algiers",
});

const FORMAT_HEURE = new Intl.DateTimeFormat("fr-DZ", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "Africa/Algiers",
});

export const STATUTS_RESERVATION = [
  { value: "", label: "Tous les statuts" },
  { value: "A_VENIR", label: "À venir" },
  { value: "EN_COURS", label: "En cours" },
  { value: "TERMINEE", label: "Terminée" },
  { value: "ANNULEE", label: "Annulée" },
];

export function formatDateReservation(value) {
  if (!value) return "—";
  return FORMAT_DATE.format(new Date(value));
}

export function formatHeureReservation(value) {
  if (!value) return "—";
  return FORMAT_HEURE.format(new Date(value));
}

export function formatMontant(value) {
  if (value == null || value === "") return "—";
  const montant = Number(value);
  if (!Number.isFinite(montant)) return "—";
  return `${montant.toLocaleString("fr-DZ", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} DA`;
}

export function formatDuree(minutes) {
  if (minutes == null) return "—";
  const total = Number(minutes);
  if (!Number.isFinite(total) || total <= 0) return "—";
  const heures = Math.floor(total / 60);
  const reste = Math.round(total % 60);
  if (heures === 0) return `${reste} min`;
  if (reste === 0) return `${heures} h`;
  return `${heures} h ${reste} min`;
}

export function normaliserRecherche(value) {
  return String(value ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

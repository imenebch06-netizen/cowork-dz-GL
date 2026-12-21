import { CalendarDays, Clock, User } from "lucide-react";
import Card from "./Card";
import StatusBadge from "./StatusBadge";

function Row({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3 text-sm">
      <Icon
        size={15}
        className="mt-0.5 shrink-0 text-subtle"
        aria-hidden="true"
      />
      <span className="w-24 shrink-0 text-muted">{label}</span>
      <span className="flex-1 font-medium text-body">{value}</span>
    </div>
  );
}

/**
 * Résumé d'une réservation — destiné aux pages US-14 / US-15 / US-16
 * (membre B). Props minimales : `booking` + slot `children` pour l'action
 * (annuler, confirmer, payer…).
 *
 * booking : { id, salle, date, heure_debut, heure_fin, client, montant,
 *             statut }
 */
export default function BookingSummaryCard({
  booking,
  children,
  className = "",
  ...props
}) {
  return (
    <Card className={` ${className}`} {...props}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-sand-deep">
            Réservation {booking?.reference ? `#${booking.reference}` : ""}
          </p>
          <h3 className="mt-1.5 font-display text-base font-semibold text-ink">
            {booking?.salle ?? "Salle"}
          </h3>
        </div>
        <StatusBadge status={booking?.statut} />
      </div>

      <div className="mt-4 space-y-2.5 border-t border-line pt-4">
        <Row icon={CalendarDays} label="Date" value={booking?.date ?? "—"} />
        <Row
          icon={Clock}
          label="Créneau"
          value={
            booking?.heure_debut && booking?.heure_fin
              ? `${booking.heure_debut} – ${booking.heure_fin}`
              : "—"
          }
        />
        {booking?.client && (
          <Row icon={User} label="Client" value={booking.client} />
        )}
      </div>

      {booking?.montant != null && (
        <div className="mt-4 flex items-baseline justify-between border-t border-line pt-4">
          <span className="text-sm text-muted">Total</span>
          <span className="font-display text-lg font-bold text-ink">
            {booking.montant}
          </span>
        </div>
      )}

      {children && (
        <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-4">
          {children}
        </div>
      )}
    </Card>
  );
}

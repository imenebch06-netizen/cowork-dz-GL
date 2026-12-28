import BookingSummaryCard from "../ui/BookingSummaryCard";
import StatusBadge from "../ui/StatusBadge";
import {
  formatDateReservation,
  formatDuree,
  formatHeureReservation,
  formatMontant,
} from "./reservationUtils";

function versBooking(reservation) {
  return {
    reference: reservation.id
      ? String(reservation.id).slice(0, 8).toUpperCase()
      : "",
    salle: reservation.salle?.nom ?? "Salle",
    date: formatDateReservation(reservation.debut),
    heure_debut: formatHeureReservation(reservation.debut),
    heure_fin: formatHeureReservation(reservation.fin),
    client: reservation.etudiant_email,
    montant: formatMontant(reservation.tarif_final),
    statut: reservation.statut,
  };
}

export default function ReservationTable({ reservations }) {
  return (
    <>
      <div className="hidden overflow-x-auto lg:block">
        <table className="w-full min-w-[52rem] text-left text-sm">
          <thead className="bg-canvas-soft/70 text-xs font-semibold uppercase tracking-[0.12em] text-muted">
            <tr>
              <th scope="col" className="px-6 py-3">
                Salle
              </th>
              <th scope="col" className="px-4 py-3">
                Client
              </th>
              <th scope="col" className="px-4 py-3">
                Créneau
              </th>
              <th scope="col" className="px-4 py-3">
                Durée
              </th>
              <th scope="col" className="px-4 py-3">
                Montant
              </th>
              <th scope="col" className="px-6 py-3">
                Statut
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {reservations.map((reservation) => (
              <tr
                key={reservation.id}
                className="transition duration-150 hover:bg-canvas-soft/60"
              >
                <td className="px-6 py-4 align-top">
                  <p className="font-medium text-ink">
                    {reservation.salle?.nom ?? "Salle"}
                  </p>
                  {reservation.salle?.ville && (
                    <p className="mt-0.5 text-xs text-muted">
                      {reservation.salle.ville}
                    </p>
                  )}
                </td>
                <td className="px-4 py-4 align-top text-body">
                  {reservation.etudiant_email ?? "—"}
                </td>
                <td className="px-4 py-4 align-top">
                  <p className="text-body">
                    {formatDateReservation(reservation.debut)}
                  </p>
                  <p className="mt-0.5 text-xs text-muted">
                    {formatHeureReservation(reservation.debut)} –{" "}
                    {formatHeureReservation(reservation.fin)}
                  </p>
                </td>
                <td className="px-4 py-4 align-top text-body">
                  {formatDuree(reservation.duree_minutes)}
                </td>
                <td className="px-4 py-4 align-top font-semibold text-ink">
                  {formatMontant(reservation.tarif_final)}
                </td>
                <td className="px-6 py-4 align-top">
                  <StatusBadge status={reservation.statut} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="grid gap-4 p-4 lg:hidden">
        {reservations.map((reservation) => (
          <li key={reservation.id}>
            <BookingSummaryCard
              booking={versBooking(reservation)}
              className="h-full"
            />
          </li>
        ))}
      </ul>
    </>
  );
}

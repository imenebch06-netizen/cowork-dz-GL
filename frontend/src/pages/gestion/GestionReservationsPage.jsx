import { Link } from "react-router-dom";

export default function GestionReservationsPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">
        Réservations de mes salles
      </h1>
      <p className="mt-1 text-slate-600">
        Tableau de bord des réservations réservé aux gestionnaires (US-16) — en
        cours de développement.
      </p>

      <div className="mt-6 rounded-lg border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-600">
        Le tableau de bord global (statut des réservations, soldes, alertes)
        sera disponible ici.
      </div>

      <Link
        to="/gestion"
        className="mt-4 inline-block text-sm font-medium text-blue-700 hover:underline"
      >
        ← Retour à l'espace gestionnaire
      </Link>
    </div>
  );
}

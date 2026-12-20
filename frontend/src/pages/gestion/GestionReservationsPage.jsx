import { ArrowLeft, CalendarCheck, Construction } from "lucide-react";
import { Link } from "react-router-dom";

export default function GestionReservationsPage() {
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center gap-4">
        <span className="icon-tile">
          <CalendarCheck size={18} aria-hidden="true" />
        </span>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Réservations de mes salles
          </h1>
          <p className="text-sm text-slate-600">
            Tableau de bord des réservations réservé aux gestionnaires (US-16).
          </p>
        </div>
      </header>

      <div className="card card-pad text-center">
        <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 ring-1 ring-amber-100">
          <Construction size={22} aria-hidden="true" />
        </span>
        <p className="mt-3 font-display font-bold text-slate-900">
          En cours de développement
        </p>
        <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-slate-600">
          Le tableau de bord global (statut des réservations, alertes, soldes)
          sera disponible ici.
        </p>
        <Link to="/gestion" className="btn btn-secondary mt-5">
          <ArrowLeft size={15} aria-hidden="true" />
          Retour à l'espace gestionnaire
        </Link>
      </div>
    </div>
  );
}

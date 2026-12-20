import { ArrowRight, CalendarCheck, Building2 } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/auth-context";

const MANAGEMENT_LINKS = [
  {
    to: "/gestion/salles",
    icon: Building2,
    title: "Mes salles",
    description: "Créer, modifier et supprimer vos salles (US-10).",
  },
  {
    to: "/gestion/reservations",
    icon: CalendarCheck,
    title: "Réservations",
    description: "Suivre et gérer les réservations de vos salles (US-16).",
  },
];

export default function EspaceGestionPage() {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <header className="card card-pad bg-brand-gradient relative overflow-hidden border-0 text-white">
        <div
          className="pointer-events-none absolute -right-12 -top-12 size-44 rounded-full bg-white/15 blur-2xl"
          aria-hidden="true"
        />
        <div className="relative flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="badge bg-white/20 text-white">
              Espace réservé aux gestionnaires
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
              Bonjour {user?.prenom || user?.email} 👋
            </h1>
            <p className="mt-1 text-sm text-white/85">
              Votre tableau de bord dédié, au même endroit.
            </p>
          </div>
          <span className="badge bg-white/20 text-white">
            Rôle GESTIONNAIRE
          </span>
        </div>
      </header>

      <section className="grid gap-5 sm:grid-cols-2">
        {MANAGEMENT_LINKS.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className="card card-pad card-hover block"
            >
              <span className="icon-tile">
                <Icon size={18} aria-hidden="true" />
              </span>
              <h2 className="mt-4 font-display text-base font-bold text-slate-900">
                {item.title}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                {item.description}
              </p>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand-600">
                Ouvrir <ArrowRight size={15} aria-hidden="true" />
              </span>
            </Link>
          );
        })}
      </section>

      <p className="alert alert-success">
        Cet espace est réservé aux comptes au rôle{" "}
        <strong className="mx-1">GESTIONNAIRE</strong> : un étudiant qui tente
        d'y accéder reçoit une erreur 403.
      </p>
    </div>
  );
}

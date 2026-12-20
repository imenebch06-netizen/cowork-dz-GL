import {
  Building2,
  CalendarCheck,
  Rocket,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/auth-context";

const FEATURES = [
  {
    icon: Building2,
    title: "Catalogue des salles",
    description:
      "Parcourez les salles disponibles, leurs capacités et leurs équipements (US-07).",
    available: false,
  },
  {
    icon: CalendarCheck,
    title: "Réservation en ligne",
    description:
      "Choisissez un créneau et réservez en quelques clics, sans appel ni papier (US-14).",
    available: false,
  },
  {
    icon: ShieldCheck,
    title: "Espace gestionnaire",
    description:
      "Gérez vos salles, vos réservations et vos tarifs depuis un tableau de bord dédié (US-02).",
    available: true,
    to: "/gestion",
    roles: "GESTIONNAIRE",
  },
];

export default function HomePage() {
  const { isAuthenticated, isGestionnaire, user } = useAuth();

  return (
    <div className="space-y-8">
      <section className="card bg-brand-gradient relative overflow-hidden border-0 p-8 text-white sm:p-10">
        <div
          className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-white/15 blur-2xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 left-1/3 size-64 rounded-full bg-white/10 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative">
          <span className="badge bg-white/20 text-white">
            <Sparkles size={13} aria-hidden="true" />
            Plateforme algérienne de coworking
          </span>

          <h1 className="mt-4 max-w-2xl text-3xl font-extrabold tracking-tight sm:text-4xl">
            Réservez votre salle d'étude en quelques secondes.
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/85 sm:text-base">
            DZ-Cowork réunit les étudiants et les gestionnaires sur une
            interface unique : disponibilités en temps réel, réservation
            instantanée et suivi simplifié.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            {isAuthenticated ? (
              <>
                <Link to="/" className="btn btn-light">
                  <Rocket size={16} aria-hidden="true" />
                  Bonjour {user?.prenom || "à vous"}
                </Link>
                {isGestionnaire && (
                  <Link to="/gestion" className="btn btn-secondary">
                    Ouvrir mon espace gestionnaire
                  </Link>
                )}
              </>
            ) : (
              <>
                <Link to="/register" className="btn btn-light">
                  <Rocket size={16} aria-hidden="true" />
                  Créer un compte
                </Link>
                <Link
                  to="/login"
                  className="btn border border-white/40 bg-white/10 text-white hover:bg-white/20"
                >
                  Se connecter
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      <section className="grid gap-5 sm:grid-cols-3">
        {FEATURES.map((feature) => {
          const allowed =
            !feature.roles ||
            (feature.roles === "GESTIONNAIRE" && isGestionnaire);
          const Icon = feature.icon;
          const open = feature.available && allowed;

          const body = (
            <article className="card card-pad card-hover h-full">
              <span className="icon-tile">
                <Icon size={18} aria-hidden="true" />
              </span>
              <h2 className="mt-4 font-display text-base font-bold text-slate-900">
                {feature.title}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                {feature.description}
              </p>
              <p
                className={`mt-4 text-sm font-semibold ${
                  open ? "text-brand-600" : "text-slate-400"
                }`}
              >
                {open ? "Ouvrir →" : "Bientôt disponible"}
              </p>
            </article>
          );

          return open ? (
            <Link key={feature.title} to={feature.to} className="block">
              {body}
            </Link>
          ) : (
            <div key={feature.title}>{body}</div>
          );
        })}
      </section>
    </div>
  );
}

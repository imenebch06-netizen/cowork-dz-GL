import { Link } from "react-router-dom";
import { useAuth } from "../context/auth-context";

const FEATURES = [
  {
    title: "Catalogue des salles",
    description:
      "Consultez les salles disponibles et leurs équipements (US-07).",
    available: false,
  },
  {
    title: "Réservation en ligne",
    description: "Choisissez un créneau et réservez en quelques clics (US-14).",
    available: false,
  },
  {
    title: "Espace gestionnaire",
    description:
      "Gérez vos salles, vos réservations et vos tarifs (US-02, US-10).",
    available: true,
    to: "/gestion",
    roles: "GESTIONNAIRE",
  },
];

export default function HomePage() {
  const { isAuthenticated, isGestionnaire } = useAuth();

  return (
    <div>
      <section className="rounded-lg bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-900">
          Bienvenue sur DZ-Cowork
        </h1>
        <p className="mt-2 text-slate-600">
          Réservez des salles d'étude et de travail en Algérie, simplement et en
          toute transparence.
        </p>
        {!isAuthenticated && (
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              to="/register"
              className="rounded bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
            >
              Créer un compte
            </Link>
            <Link
              to="/login"
              className="rounded border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Se connecter
            </Link>
          </div>
        )}
      </section>

      <section className="mt-6 grid gap-4 sm:grid-cols-3">
        {FEATURES.map((feature) => {
          const allowed =
            !feature.roles ||
            (feature.roles === "GESTIONNAIRE" && isGestionnaire);

          return (
            <article
              key={feature.title}
              className="rounded-lg border border-slate-200 bg-white p-4"
            >
              <h2 className="font-semibold text-slate-900">{feature.title}</h2>
              <p className="mt-1 text-sm text-slate-600">
                {feature.description}
              </p>
              {feature.available && allowed ? (
                <Link
                  to={feature.to}
                  className="mt-3 inline-block text-sm font-medium text-blue-700 hover:underline"
                >
                  Ouvrir →
                </Link>
              ) : (
                <p className="mt-3 text-sm font-medium text-slate-400">
                  Bientôt disponible
                </p>
              )}
            </article>
          );
        })}
      </section>
    </div>
  );
}

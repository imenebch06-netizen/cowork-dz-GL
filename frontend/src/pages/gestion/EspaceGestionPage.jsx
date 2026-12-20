import { Link } from "react-router-dom";
import { useAuth } from "../../context/auth-context";

const MANAGEMENT_LINKS = [
  {
    to: "/gestion/salles",
    title: "Mes salles",
    description: "Créer, modifier et supprimer vos salles (US-10).",
  },
  {
    to: "/gestion/reservations",
    title: "Réservations",
    description: "Suivre et gérer les réservations de vos salles (US-16).",
  },
];

export default function EspaceGestionPage() {
  const { user } = useAuth();

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">Espace gestionnaire</h1>
      <p className="mt-1 text-slate-600">
        Bonjour {user?.prenom || user?.email} — votre tableau de bord dédié.
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {MANAGEMENT_LINKS.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm transition hover:border-blue-400 hover:shadow"
          >
            <h2 className="font-semibold text-slate-900">{item.title}</h2>
            <p className="mt-1 text-sm text-slate-600">{item.description}</p>
            <span className="mt-3 inline-block text-sm font-medium text-blue-700">
              Ouvrir →
            </span>
          </Link>
        ))}
      </div>

      <p className="mt-6 rounded border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">
        Cet espace est réservé aux comptes au rôle <strong>GESTIONNAIRE</strong>{" "}
        : un étudiant qui tente d'y accéder reçoit une erreur 403.
      </p>
    </div>
  );
}

import { Link } from "react-router-dom";

export default function AccessDeniedPage() {
  return (
    <div className="mx-auto max-w-xl rounded-lg border border-red-200 bg-red-50 p-6 text-center">
      <p className="text-3xl font-bold text-red-700">403</p>
      <h1 className="mt-2 text-xl font-semibold text-slate-900">
        Accès refusé
      </h1>
      <p className="mt-2 text-sm text-slate-700">
        Cette page est réservée aux gestionnaires. Si vous pensez que c'est une
        erreur, contactez un administrateur.
      </p>
      <Link
        to="/"
        className="mt-4 inline-block rounded bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
      >
        Retour à l'accueil
      </Link>
    </div>
  );
}

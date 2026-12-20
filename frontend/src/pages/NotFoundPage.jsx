import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <div className="mx-auto max-w-xl rounded-lg border border-slate-200 bg-white p-6 text-center">
      <p className="text-3xl font-bold text-slate-700">404</p>
      <h1 className="mt-2 text-xl font-semibold text-slate-900">
        Page introuvable
      </h1>
      <p className="mt-2 text-sm text-slate-700">
        La page que vous recherchez n'existe pas ou a été déplacée.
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

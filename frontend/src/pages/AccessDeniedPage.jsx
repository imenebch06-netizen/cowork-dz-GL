import { Lock } from "lucide-react";
import { Link } from "react-router-dom";

export default function AccessDeniedPage() {
  return (
    <div className="mx-auto max-w-xl">
      <div className="card card-pad text-center">
        <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-red-50 text-red-600 ring-1 ring-red-100">
          <Lock size={24} aria-hidden="true" />
        </span>
        <p className="mt-4 text-4xl font-extrabold tracking-tight text-slate-900">
          403
        </p>
        <h1 className="mt-1 font-display text-xl font-bold text-slate-900">
          Accès refusé
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600">
          Cette page est réservée aux gestionnaires. Si vous pensez que c'est
          une erreur, contactez un administrateur.
        </p>
        <Link to="/" className="btn btn-primary mt-5">
          Retour à l'accueil
        </Link>
      </div>
    </div>
  );
}

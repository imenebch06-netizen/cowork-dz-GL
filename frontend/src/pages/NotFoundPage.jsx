import { Compass } from "lucide-react";
import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <div className="mx-auto max-w-xl">
      <div className="card card-pad text-center">
        <span className="icon-tile mx-auto size-14 rounded-2xl">
          <Compass size={24} aria-hidden="true" />
        </span>
        <p className="mt-4 text-4xl font-extrabold tracking-tight text-slate-900">
          404
        </p>
        <h1 className="mt-1 font-display text-xl font-bold text-slate-900">
          Page introuvable
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600">
          La page que vous recherchez n'existe pas ou a été déplacée.
        </p>
        <Link to="/" className="btn btn-primary mt-5">
          Retour à l'accueil
        </Link>
      </div>
    </div>
  );
}

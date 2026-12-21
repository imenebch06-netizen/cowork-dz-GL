import { Compass } from "lucide-react";
import { ButtonLink } from "../components/ui/Button";

export default function NotFoundPage() {
  return (
    <div className="mx-auto max-w-lg py-8">
      <div className="rounded-panel border border-line bg-surface p-8 text-center shadow-card sm:p-10">
        <span className="mx-auto flex size-12 items-center justify-center rounded-card border border-line bg-canvas-soft text-ink">
          <Compass size={20} aria-hidden="true" />
        </span>

        <p className="mt-5 text-xs font-semibold uppercase tracking-[0.2em] text-sand-deep">
          Erreur 404
        </p>
        <h1 className="mt-2 text-2xl font-bold text-ink">Page introuvable</h1>
        <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-muted">
          La page que vous recherchez n'existe pas ou a été déplacée.
        </p>

        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <ButtonLink to="/" size="lg">
            Retour à l'accueil
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}

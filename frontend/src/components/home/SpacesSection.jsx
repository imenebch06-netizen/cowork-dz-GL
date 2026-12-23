import { ArrowRight, Building2 } from "lucide-react";
import { useEffect, useState } from "react";
import { listSalles } from "../../api/salles";
import SalleCard from "../salles/SalleCard";
import Reveal from "../motion/Reveal";
import { ButtonLink } from "../ui/Button";
import Card from "../ui/Card";
import ErrorBanner from "../ui/ErrorBanner";
import PageHeader from "../ui/PageHeader";

function RoomsSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Chargement des salles…"
      className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4"
    >
      <span className="sr-only">Chargement des salles…</span>
      {Array.from({ length: 4 }, (_, index) => (
        <Card
          key={index}
          padded={false}
          className="animate-pulse overflow-hidden"
        >
          <div className="h-40 bg-sand-soft" />
          <div className="space-y-3 p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="h-5 w-2/3 rounded bg-sand-soft" />
              <div className="h-5 w-14 rounded bg-sand-soft" />
            </div>
            <div className="h-3 w-full rounded bg-sand-soft" />
            <div className="h-3 w-4/5 rounded bg-sand-soft" />
            <div className="flex gap-3 pt-1">
              <div className="h-3 w-16 rounded bg-sand-soft" />
              <div className="h-3 w-20 rounded bg-sand-soft" />
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}

export default function SpacesSection() {
  const [salles, setSalles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    listSalles(undefined, { signal: controller.signal })
      .then((items) => {
        if (active) {
          setSalles(items.filter((salle) => salle.est_active !== false));
        }
      })
      .catch((err) => {
        if (active && !controller.signal.aborted) setError(err);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [retryKey]);

  function handleRetry() {
    setLoading(true);
    setError(null);
    setRetryKey((current) => current + 1);
  }

  return (
    <section>
      <PageHeader
        eyebrow="Salles disponibles"
        title="Trouvez une salle près de chez vous"
        description="Les salles publiées par les gestionnaires, récupérées en direct depuis le catalogue DZ-Cowork : capacité, équipements, localisation et tarif horaire."
        actions={
          <ButtonLink to="/salles" variant="secondary" size="sm">
            Voir tout le catalogue
            <ArrowRight size={15} aria-hidden="true" />
          </ButtonLink>
        }
      />

      {loading ? (
        <RoomsSkeleton />
      ) : error ? (
        <ErrorBanner error={error} onRetry={handleRetry} />
      ) : salles.length === 0 ? (
        <Card className="flex flex-col items-center px-6 py-12 text-center">
          <span className="flex size-12 items-center justify-center rounded-card border border-line bg-canvas-soft text-ink">
            <Building2 size={20} aria-hidden="true" />
          </span>
          <h2 className="mt-4 font-display text-base font-semibold text-ink">
            Aucune salle publiée pour le moment
          </h2>
          <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted">
            Les gestionnaires n'ont pas encore ajouté de salle au catalogue.
            Revenez bientôt ou proposez votre propre espace.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <ButtonLink to="/devenir-gestionnaire" size="sm">
              Proposer une salle
            </ButtonLink>
            <ButtonLink to="/salles" variant="secondary" size="sm">
              Ouvrir le catalogue
            </ButtonLink>
          </div>
        </Card>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {salles.slice(0, 4).map((salle, index) => (
            <Reveal
              key={salle.id}
              from={index % 2 === 0 ? "up" : "zoom"}
              delay={index * 100}
              duration={750}
              className="h-full"
            >
              <SalleCard salle={salle} />
            </Reveal>
          ))}
        </div>
      )}
    </section>
  );
}

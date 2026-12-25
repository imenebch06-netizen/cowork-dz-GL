import { Building2, CalendarSearch } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listSalles } from "../api/salles";
import SalleCard from "../components/salles/SalleCard";
import { SallesGridSkeleton } from "../components/salles/SalleSkeleton";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import ErrorBanner from "../components/ui/ErrorBanner";
import PageHeader from "../components/ui/PageHeader";

export default function SallesPage() {
  const [salles, setSalles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    listSalles(undefined, { signal: controller.signal })
      .then((items) => {
        if (active) setSalles(items);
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
    <div>
      <PageHeader
        eyebrow="Catalogue"
        title="Nos salles"
        description="Explorez les espaces disponibles : capacité, équipements, localisation et tarif horaire."
        actions={
          <Link
            to="/salles/disponibilite"
            className="inline-flex items-center gap-2 text-sm font-medium text-muted underline-offset-4 transition hover:text-ink hover:underline"
          >
            <CalendarSearch size={16} aria-hidden="true" />
            Rechercher par disponibilité
          </Link>
        }
      />

      {loading ? (
        <SallesGridSkeleton />
      ) : error ? (
        <ErrorBanner error={error} onRetry={handleRetry} />
      ) : salles.length === 0 ? (
        <Card className="flex flex-col items-center px-6 py-14 text-center">
          <span className="flex size-12 items-center justify-center rounded-card border border-line bg-canvas-soft text-ink">
            <Building2 size={20} aria-hidden="true" />
          </span>
          <h2 className="mt-4 font-display text-base font-semibold text-ink">
            Aucune salle disponible pour le moment
          </h2>
          <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted">
            Le catalogue sera bientôt enrichi. Revenez consulter nos espaces ou
            retournez à l'accueil.
          </p>
          <Link to="/" className="mt-6">
            <Button variant="secondary">Retour à l'accueil</Button>
          </Link>
        </Card>
      ) : (
        <section aria-label="Liste des salles">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {salles.map((salle) => (
              <SalleCard key={salle.id} salle={salle} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

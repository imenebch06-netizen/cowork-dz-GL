import {
  ArrowLeft,
  CalendarCheck,
  Clock3,
  ExternalLink,
  MapPin,
  Users,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getErrorKind } from "../api/errors";
import { getSalle } from "../api/salles";
import SalleImage from "../components/salles/SalleImage";
import { SalleDetailSkeleton } from "../components/salles/SalleSkeleton";
import {
  TYPE_SALLE_LABELS,
  formatHeure,
  formatLocalisation,
  formatTarifHoraire,
  getOpenStreetMapUrl,
  trierImages,
} from "../components/salles/salleUtils";
import Badge from "../components/ui/Badge";
import { ButtonLink } from "../components/ui/Button";
import Card, { CardHeader } from "../components/ui/Card";
import ErrorBanner from "../components/ui/ErrorBanner";
import PageHeader from "../components/ui/PageHeader";

function SalleDetailContent({ id }) {
  const [salle, setSalle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    getSalle(id, { signal: controller.signal })
      .then((data) => {
        if (active) setSalle(data);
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
  }, [id, retryKey]);

  function handleRetry() {
    setLoading(true);
    setError(null);
    setRetryKey((current) => current + 1);
  }

  if (loading) {
    return <SalleDetailSkeleton />;
  }

  if (error) {
    if (getErrorKind(error) === "not-found") {
      return (
        <Card className="flex flex-col items-center px-6 py-14 text-center">
          <span className="flex size-12 items-center justify-center rounded-card border border-line bg-canvas-soft text-ink">
            <MapPin size={20} aria-hidden="true" />
          </span>
          <h1 className="mt-4 font-display text-lg font-semibold text-ink">
            Salle introuvable ou indisponible
          </h1>
          <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted">
            Cette salle n'existe pas ou n'est pas publiée. Consultez le
            catalogue pour découvrir nos espaces disponibles.
          </p>
          <ButtonLink to="/salles" variant="secondary" className="mt-6">
            <ArrowLeft size={15} aria-hidden="true" />
            Retour aux salles
          </ButtonLink>
        </Card>
      );
    }

    return (
      <div className="space-y-5">
        <ErrorBanner error={error} />
        <ButtonLink to="/salles" variant="secondary">
          <ArrowLeft size={15} aria-hidden="true" />
          Retour aux salles
        </ButtonLink>
        <div>
          <button
            type="button"
            onClick={handleRetry}
            className="text-sm font-semibold text-ink underline underline-offset-4"
          >
            Réessayer le chargement
          </button>
        </div>
      </div>
    );
  }

  if (!salle) return null;

  const images = trierImages(salle.images);
  const safeIndex = Math.min(activeIndex, Math.max(images.length - 1, 0));
  const activeImage = images[safeIndex] ?? null;
  const equipements = salle.equipements ?? [];
  const adresseComplete = formatLocalisation(salle, true);
  const tarif = formatTarifHoraire(salle.tarif_horaire);
  const ouverture = formatHeure(salle.heure_ouverture);
  const fermeture = formatHeure(salle.heure_fermeture);
  const osMapUrl = getOpenStreetMapUrl(salle.latitude, salle.longitude);

  return (
    <div>
      <PageHeader
        eyebrow={TYPE_SALLE_LABELS[salle.type_salle] ?? "Salle"}
        title={salle.nom}
        description={adresseComplete || undefined}
        breadcrumbs={
          <>
            <Link to="/salles" className="hover:text-ink">
              Salles
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-ink">{salle.nom}</span>
          </>
        }
        actions={
          salle.est_active ? (
            <ButtonLink to={`/reserver/${salle.id}`}>
              <CalendarCheck size={15} aria-hidden="true" />
              Réserver cette salle
            </ButtonLink>
          ) : (
            <ButtonLink to="/salles" variant="secondary">
              <ArrowLeft size={15} aria-hidden="true" />
              Retour aux salles
            </ButtonLink>
          )
        }
      />

      <div className="mb-6 flex flex-wrap gap-2">
        <Badge variant={salle.est_active ? "success" : "warning"}>
          {salle.est_active ? "Salle active" : "Salle inactive"}
        </Badge>
        {salle.fermee_jours_feries && (
          <Badge variant="neutral">Fermée les jours fériés</Badge>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          <section aria-label="Photos de la salle">
            <SalleImage
              src={activeImage?.url}
              alt={
                activeImage?.legende
                  ? `${activeImage.legende} — ${salle.nom}`
                  : `Photo de ${salle.nom}`
              }
              label={salle.nom}
              className="aspect-[16/10] rounded-panel border border-line"
              priority
            />

            {images.length > 1 && (
              <div
                className="mt-3 flex flex-wrap gap-2"
                role="group"
                aria-label="Miniatures des photos"
              >
                {images.map((image, index) => (
                  <button
                    key={image.id ?? index}
                    type="button"
                    onClick={() => setActiveIndex(index)}
                    aria-pressed={index === safeIndex}
                    aria-label={`Afficher la photo ${index + 1}${
                      image.legende ? ` : ${image.legende}` : ""
                    }`}
                    className={`overflow-hidden rounded-control border transition focus:outline-none focus-visible:ring-2 focus-visible:ring-ink/40 ${
                      index === safeIndex
                        ? "border-ink ring-1 ring-ink"
                        : "border-line hover:border-line-strong"
                    }`}
                  >
                    <SalleImage
                      src={image.url}
                      alt={`Miniature ${index + 1} : ${image.legende || salle.nom}`}
                      label={`Photo ${index + 1}`}
                      className="aspect-[4/3] w-20"
                    />
                  </button>
                ))}
              </div>
            )}
          </section>

          {salle.description && (
            <Card>
              <CardHeader title="Description" />
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-muted">
                {salle.description}
              </p>
            </Card>
          )}

          <Card>
            <CardHeader
              title="Équipements"
              description="Ce que vous trouverez dans cette salle."
            />
            {equipements.length > 0 ? (
              <ul className="mt-4 flex flex-wrap gap-2">
                {equipements.map((equipement) => (
                  <li key={equipement.id ?? equipement.nom}>
                    <Badge variant="sand">{equipement.nom}</Badge>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-muted">
                Aucun équipement renseigné pour cette salle.
              </p>
            )}
          </Card>

          <Card>
            <CardHeader title="Localisation" />
            <p className="mt-3 flex items-start gap-2 text-sm leading-relaxed text-body">
              <MapPin
                size={16}
                className="mt-0.5 shrink-0 text-sand-deep"
                aria-hidden="true"
              />
              <span>{adresseComplete || "Adresse non renseignée"}</span>
            </p>
            {osMapUrl && (
              <a
                href={osMapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-ink underline underline-offset-4 transition hover:text-ink-soft"
              >
                Voir sur OpenStreetMap
                <ExternalLink size={14} aria-hidden="true" />
              </a>
            )}
          </Card>
        </div>

        <aside className="space-y-6">
          <Card>
            <CardHeader title="Informations clés" />
            <dl className="mt-4 divide-y divide-line text-sm">
              <div className="flex items-center justify-between gap-3 py-3 first:pt-0">
                <dt className="text-muted">Tarif horaire</dt>
                <dd className="font-display text-lg font-bold text-ink">
                  {tarif ?? "—"}
                  {tarif && (
                    <span className="text-xs font-normal text-muted"> / h</span>
                  )}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-3">
                <dt className="flex items-center gap-1.5 text-muted">
                  <Users size={14} aria-hidden="true" />
                  Capacité
                </dt>
                <dd className="font-medium text-ink">
                  {salle.capacite} places
                </dd>
              </div>
              {salle.surface_m2 != null && (
                <div className="flex items-center justify-between gap-3 py-3">
                  <dt className="text-muted">Surface</dt>
                  <dd className="font-medium text-ink">
                    {salle.surface_m2} m²
                  </dd>
                </div>
              )}
              {(ouverture || fermeture) && (
                <div className="flex items-center justify-between gap-3 py-3">
                  <dt className="flex items-center gap-1.5 text-muted">
                    <Clock3 size={14} aria-hidden="true" />
                    Horaires
                  </dt>
                  <dd className="font-medium text-ink">
                    {ouverture ?? "—"} – {fermeture ?? "—"}
                  </dd>
                </div>
              )}
            </dl>
          </Card>

          <Card className="border-sand/40 bg-sand-soft/60">
            <Badge variant="sand">
              {salle.est_active ? "Réservation en ligne" : "Salle inactive"}
            </Badge>
            <h2 className="mt-3 font-display text-base font-semibold text-ink">
              Réserver un créneau
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">
              {salle.est_active
                ? "Choisissez une date et un horaire, puis vérifiez le tarif estimé avant de confirmer. Connexion requise."
                : "Cette salle n'est pas disponible à la réservation pour le moment."}
            </p>
            {salle.est_active && (
              <ButtonLink to={`/reserver/${salle.id}`} className="mt-4 w-full">
                <CalendarCheck size={16} aria-hidden="true" />
                Réserver
              </ButtonLink>
            )}
          </Card>
        </aside>
      </div>
    </div>
  );
}

/** Remonte le composant à chaque changement d'identifiant de salle. */
export default function SalleDetailPage() {
  const { id } = useParams();
  return <SalleDetailContent key={id} id={id} />;
}

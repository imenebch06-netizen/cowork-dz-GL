import { ArrowLeft, CalendarCheck, Clock3, Info, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { creerReservation, fetchApercuTarif } from "../api/reservations";
import {
  getApiErrorMessage,
  getErrorKind,
  getFieldErrors,
} from "../api/errors";
import { getSalle } from "../api/salles";
import SalleImage from "../components/salles/SalleImage";
import {
  TYPE_SALLE_LABELS,
  formatHeure,
  formatLocalisation,
  formatTarifHoraire,
  getImagePrincipale,
} from "../components/salles/salleUtils";
import Alert from "../components/ui/Alert";
import Badge from "../components/ui/Badge";
import BookingSummaryCard from "../components/ui/BookingSummaryCard";
import Button, { ButtonLink } from "../components/ui/Button";
import Card, { CardHeader } from "../components/ui/Card";
import ErrorBanner from "../components/ui/ErrorBanner";
import Input from "../components/ui/Input";
import PageHeader from "../components/ui/PageHeader";
import Spinner from "../components/ui/Spinner";
import { useToast } from "../components/ui/toast-context";
import { useAuth } from "../context/auth-context";

// L'Algérie est en UTC+1 toute l'année : on construit les créneaux avec ce
// décalage pour que l'API les interprète en heure locale algérienne.
const ALGERIE_OFFSET = "+01:00";

function dateAlgiers(deltaJours = 0) {
  const aujourdhui = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Algiers",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const date = new Date(`${aujourdhui}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + deltaJours);
  return date.toISOString().slice(0, 10);
}

/** Normalise "9:30" / "13:30:00" en "HH:MM" ; "" si l'heure est invalide. */
function normaliserHeure(valeur) {
  if (!/^\d{1,2}:\d{2}(:\d{2})?$/.test(valeur)) return "";
  const [heures, minutes] = valeur.split(":").map(Number);
  if (heures > 23 || minutes > 59) return "";
  return `${String(heures).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

function minutesDepuisMinuit(heure) {
  const [heures, minutes] = heure.split(":").map(Number);
  return heures * 60 + minutes;
}

function heureDepuisMinutes(total) {
  const borne = Math.max(0, Math.min(23 * 60 + 59, total));
  return `${String(Math.floor(borne / 60)).padStart(2, "0")}:${String(
    borne % 60
  ).padStart(2, "0")}`;
}

/** Créneau par défaut (09:00–11:00) ajusté aux horaires réels de la salle. */
function creneauParDefaut(ouverture, fermeture) {
  const ouverte = normaliserHeure(formatHeure(ouverture)) || "08:00";
  const fermee = normaliserHeure(formatHeure(fermeture)) || "20:00";
  const minOuverture = minutesDepuisMinuit(ouverte);
  const maxFermeture = minutesDepuisMinuit(fermee);
  let debut = Math.max(minOuverture, 9 * 60);
  let fin = Math.min(maxFermeture, debut + 120);
  if (fin <= debut) {
    fin = maxFermeture;
    debut = Math.max(minOuverture, fin - 120);
  }
  return [heureDepuisMinutes(debut), heureDepuisMinutes(fin)];
}

function versIso(date, heure) {
  return `${date}T${normaliserHeure(heure)}:00${ALGERIE_OFFSET}`;
}

function formatMontant(valeur) {
  if (valeur == null) return "—";
  return `${new Intl.NumberFormat("fr-DZ", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(valeur))} DA`;
}

function formatDateFr(dateIso) {
  return new Intl.DateTimeFormat("fr-DZ", {
    dateStyle: "long",
    timeZone: "Africa/Algiers",
  }).format(new Date(dateIso));
}

function formatHeureFr(dateIso) {
  return new Intl.DateTimeFormat("fr-DZ", {
    timeStyle: "short",
    timeZone: "Africa/Algiers",
  }).format(new Date(dateIso));
}

function LigneTarif({ label, valeur, fort = false }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-2 text-sm">
      <span className={fort ? "font-medium text-ink" : "text-muted"}>
        {label}
      </span>
      <span
        className={
          fort
            ? "font-display text-lg font-bold text-ink"
            : "font-medium text-body"
        }
      >
        {valeur}
      </span>
    </div>
  );
}

function ReserverContent({ id }) {
  const { user } = useAuth();
  const { show } = useToast();

  const [salle, setSalle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [retryKey, setRetryKey] = useState(0);

  const [date, setDate] = useState(() => dateAlgiers(1));
  const [heureDebut, setHeureDebut] = useState("09:00");
  const [heureFin, setHeureFin] = useState("11:00");

  const [apercu, setApercu] = useState(null);
  const [apercuLoading, setApercuLoading] = useState(false);
  const [apercuError, setApercuError] = useState(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [confirmation, setConfirmation] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    getSalle(id, { signal: controller.signal })
      .then((data) => {
        if (active) {
          setSalle(data);
          setLoadError(null);
          const [debut, fin] = creneauParDefaut(
            data.heure_ouverture,
            data.heure_fermeture
          );
          setHeureDebut(debut);
          setHeureFin(fin);
        }
      })
      .catch((err) => {
        if (active && !controller.signal.aborted) setLoadError(err);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [id, retryKey]);

  const debutNormalise = normaliserHeure(heureDebut);
  const finNormalise = normaliserHeure(heureFin);
  const creneauValide = Boolean(
    date && debutNormalise && finNormalise && finNormalise > debutNormalise
  );
  const debutIso = creneauValide ? versIso(date, debutNormalise) : null;
  const finIso = creneauValide ? versIso(date, finNormalise) : null;

  useEffect(() => {
    if (!salle || !debutIso || !finIso) return undefined;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setApercuLoading(true);
      setApercuError(null);
      try {
        const tarif = await fetchApercuTarif(
          { salle: salle.id, debut: debutIso, fin: finIso },
          { signal: controller.signal }
        );
        if (!controller.signal.aborted) setApercu(tarif);
      } catch (err) {
        if (!controller.signal.aborted) {
          setApercu(null);
          setApercuError(err);
        }
      } finally {
        if (!controller.signal.aborted) setApercuLoading(false);
      }
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [salle, debutIso, finIso]);

  if (loading) {
    return <Spinner label="Chargement de la salle…" />;
  }

  if (loadError) {
    return (
      <div className="space-y-5">
        <ErrorBanner
          error={loadError}
          onRetry={() => setRetryKey((k) => k + 1)}
        />
        <ButtonLink to="/salles" variant="secondary">
          <ArrowLeft size={15} aria-hidden="true" />
          Retour aux salles
        </ButtonLink>
      </div>
    );
  }

  if (!salle) return null;

  const ouverture = formatHeure(salle.heure_ouverture);
  const fermeture = formatHeure(salle.heure_fermeture);
  const image = getImagePrincipale(salle);
  const tarifHoraire = formatTarifHoraire(salle.tarif_horaire);

  function effacerApercu() {
    setApercu(null);
    setApercuError(null);
    setApercuLoading(false);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!creneauValide) return;

    setSubmitting(true);
    setSubmitError(null);
    setFieldErrors({});
    try {
      const reservation = await creerReservation({
        salle: salle.id,
        debut: debutIso,
        fin: finIso,
      });
      setConfirmation(reservation);
      show("Votre réservation est confirmée.", "success");
    } catch (err) {
      setSubmitError(err);
      setFieldErrors(getFieldErrors(err));
    } finally {
      setSubmitting(false);
    }
  }

  if (confirmation) {
    return (
      <div>
        <PageHeader
          eyebrow="Réservation confirmée"
          title="Votre créneau est réservé"
          description="Un récapitulatif de votre réservation est disponible ci-dessous."
          breadcrumbs={
            <>
              <Link to="/salles" className="hover:text-ink">
                Salles
              </Link>
              <span aria-hidden="true">/</span>
              <span className="text-ink">Confirmation</span>
            </>
          }
        />

        <div className="max-w-2xl space-y-5">
          <Alert variant="success" title="Réservation enregistrée">
            Votre place est confirmée pour {formatDateFr(confirmation.debut)},
            de {formatHeureFr(confirmation.debut)} à{" "}
            {formatHeureFr(confirmation.fin)}.
          </Alert>

          <BookingSummaryCard
            booking={{
              salle: confirmation.salle?.nom ?? salle.nom,
              date: formatDateFr(confirmation.debut),
              heure_debut: formatHeureFr(confirmation.debut),
              heure_fin: formatHeureFr(confirmation.fin),
              montant: formatMontant(confirmation.tarif_final),
              statut: confirmation.statut,
            }}
          >
            <ButtonLink to="/mon-espace" variant="secondary">
              Voir mon espace
            </ButtonLink>
            <Button
              variant="ghost"
              onClick={() => {
                setConfirmation(null);
                setSubmitError(null);
              }}
            >
              Réserver un autre créneau
            </Button>
          </BookingSummaryCard>
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow={TYPE_SALLE_LABELS[salle.type_salle] ?? "Salle"}
        title={`Réserver ${salle.nom}`}
        description={formatLocalisation(salle, true) || undefined}
        breadcrumbs={
          <>
            <Link to="/salles" className="hover:text-ink">
              Salles
            </Link>
            <span aria-hidden="true">/</span>
            <Link to={`/salles/${salle.id}`} className="hover:text-ink">
              {salle.nom}
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-ink">Réserver</span>
          </>
        }
        actions={
          <ButtonLink to={`/salles/${salle.id}`} variant="secondary">
            <ArrowLeft size={15} aria-hidden="true" />
            Détails de la salle
          </ButtonLink>
        }
      />

      <div className="mb-6 flex flex-wrap gap-2">
        {tarifHoraire && <Badge variant="sand">{tarifHoraire} / h</Badge>}
        <Badge variant="neutral">
          <Users size={13} className="mr-1" aria-hidden="true" />
          {salle.capacite} places
        </Badge>
        <Badge variant="neutral">
          <Clock3 size={13} className="mr-1" aria-hidden="true" />
          {ouverture ?? "—"} – {fermeture ?? "—"}
        </Badge>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader
            title="Choisir un créneau"
            description={`Connecté en tant que ${user?.prenom || user?.email}. La réservation est enregistrée immédiatement après confirmation.`}
          />

          <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
            <Input
              label="Date"
              type="date"
              min={dateAlgiers(0)}
              value={date}
              onChange={(event) => {
                setDate(event.target.value);
                effacerApercu();
              }}
              error={fieldErrors.debut}
              required
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Heure de début"
                type="time"
                step={60}
                min={ouverture}
                max={fermeture}
                value={heureDebut}
                onChange={(event) => {
                  setHeureDebut(event.target.value);
                  effacerApercu();
                }}
                error={fieldErrors.debut}
                hint={`Ouverture : ${ouverture ?? "08:00"} – ${
                  fermeture ?? "20:00"
                }`}
              />

              <Input
                label="Heure de fin"
                type="time"
                step={60}
                min={ouverture}
                max={fermeture}
                value={heureFin}
                onChange={(event) => {
                  setHeureFin(event.target.value);
                  effacerApercu();
                }}
                error={
                  fieldErrors.fin ??
                  (finNormalise &&
                  debutNormalise &&
                  finNormalise <= debutNormalise
                    ? "La fin doit être postérieure au début."
                    : undefined)
                }
              />
            </div>

            {submitError && (
              <div className="space-y-2">
                <ErrorBanner error={submitError} />
                {getErrorKind(submitError) === "conflict" && (
                  <p className="text-xs text-muted">
                    Ce créneau vient d&apos;être pris : choisissez une autre
                    plage horaire ou une autre date.
                  </p>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 border-t border-line pt-5">
              <Button
                type="submit"
                disabled={!creneauValide || submitting || Boolean(apercuError)}
              >
                <CalendarCheck size={16} aria-hidden="true" />
                {submitting
                  ? "Réservation en cours…"
                  : "Confirmer la réservation"}
              </Button>
              <ButtonLink to={`/salles/${salle.id}`} variant="secondary">
                Annuler
              </ButtonLink>
            </div>
          </form>
        </Card>

        <aside className="space-y-6">
          {image && (
            <SalleImage
              src={image.url}
              alt={
                image.legende
                  ? `${image.legende} — ${salle.nom}`
                  : `Photo de ${salle.nom}`
              }
              label={salle.nom}
              className="aspect-[16/10] rounded-panel border border-line"
            />
          )}

          <Card>
            <CardHeader title="Aperçu du tarif" />

            {apercuLoading ? (
              <Spinner label="Calcul du tarif…" size={18} />
            ) : apercuError ? (
              <Alert
                variant="warning"
                title="Aperçu indisponible"
                className="mt-4"
              >
                {getApiErrorMessage(apercuError)}
              </Alert>
            ) : apercu ? (
              <div className="mt-4 divide-y divide-line border-t border-line">
                <LigneTarif
                  label="Durée"
                  valeur={`${Math.floor(apercu.duree_minutes / 60)} h${
                    apercu.duree_minutes % 60
                      ? ` ${apercu.duree_minutes % 60} min`
                      : ""
                  }`}
                />
                <LigneTarif
                  label="Tarif de base"
                  valeur={formatMontant(apercu.tarif_base)}
                />
                {Number(apercu.montant_reduction) > 0 && (
                  <LigneTarif
                    label="Réduction (30 %)"
                    valeur={`− ${formatMontant(apercu.montant_reduction)}`}
                  />
                )}
                <LigneTarif
                  label="Total estimé"
                  valeur={formatMontant(apercu.tarif_final)}
                  fort
                />
              </div>
            ) : (
              <p className="mt-3 text-sm text-muted">
                Sélectionnez un créneau pour voir le tarif estimé.
              </p>
            )}

            <div className="mt-4 flex gap-2 rounded-control border border-line bg-canvas-soft p-3 text-xs leading-relaxed text-muted">
              <Info
                size={15}
                className="mt-0.5 shrink-0 text-sand-deep"
                aria-hidden="true"
              />
              <p>
                Tarif calculé par l&apos;API : −30 % en heures creuses (08h–11h)
                ou avec une adresse e-mail universitaire, sans cumul. Limite de
                2 réservations actives par étudiant.
              </p>
            </div>
          </Card>
        </aside>
      </div>
    </div>
  );
}

/** Remonte le formulaire à chaque changement de salle. */
export default function ReserverPage() {
  const { id } = useParams();
  return <ReserverContent key={id} id={id} />;
}

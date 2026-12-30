import { CalendarClock, CalendarSearch, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  getDisponibiliteErrorMessage,
  getJoursFeries,
  searchSallesDisponibles,
} from "../../api/sallesDisponibilite";
import SalleCard from "../../components/salles/SalleCard";
import { SallesGridSkeleton } from "../../components/salles/SalleSkeleton";
import Alert from "../../components/ui/Alert";
import Button, { ButtonLink } from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import ErrorBanner from "../../components/ui/ErrorBanner";
import Input from "../../components/ui/Input";
import PageHeader from "../../components/ui/PageHeader";

const CHAMPS = [
  "date",
  "heure_debut",
  "heure_fin",
  "capacite_min",
  "recherche",
  "ville",
  "wilaya",
];

const FORM_VIDE = {
  date: "",
  heure_debut: "",
  heure_fin: "",
  capacite_min: "",
  recherche: "",
  ville: "",
  wilaya: "",
};

const FORMAT_DATE_ALGER = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Africa/Algiers",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Date du jour en heure d'Alger (UTC+1), indépendante du fuseau du navigateur. */
function todayISO() {
  const parties = Object.fromEntries(
    FORMAT_DATE_ALGER.formatToParts(new Date())
      .filter(({ type }) => type !== "literal")
      .map(({ type, value }) => [type, value])
  );
  return `${parties.year}-${parties.month}-${parties.day}`;
}

function minutesHHMM(value) {
  const correspondance = /^(\d{2}):(\d{2})$/.exec(value ?? "");
  if (!correspondance) return null;
  const heures = Number(correspondance[1]);
  const minutes = Number(correspondance[2]);
  if (heures > 23 || minutes > 59) return null;
  return heures * 60 + minutes;
}

function construireParams(form) {
  const params = {};
  for (const champ of CHAMPS) {
    const valeur = (form[champ] ?? "").trim();
    if (valeur) params[champ] = valeur;
  }
  return params;
}

function validerForm(form) {
  const errors = {};
  if (!form.date) errors.date = "Choisissez une date.";
  else if (form.date < todayISO()) {
    errors.date = "La date ne peut pas être dans le passé.";
  }

  const debut = minutesHHMM(form.heure_debut);
  const fin = minutesHHMM(form.heure_fin);
  if (debut === null) errors.heure_debut = "Indiquez l'heure de début (HH:MM).";
  if (fin === null) errors.heure_fin = "Indiquez l'heure de fin (HH:MM).";
  if (debut !== null && fin !== null && fin <= debut) {
    errors.heure_fin =
      "L'heure de fin doit être postérieure à l'heure de début.";
  }

  if (form.capacite_min.trim() && !/^\d+$/.test(form.capacite_min.trim())) {
    errors.capacite_min = "Saisissez un nombre entier positif.";
  }

  return Object.keys(errors).length
    ? { errors, params: null }
    : { errors, params: construireParams(form) };
}

/**
 * Recherche de disponibilité par date et plage horaire (US-08).
 * Les critères sont synchronisés dans l'URL pour permettre de partager ou
 * recharger un résultat ; le chargement gère le démarrage à froid de l'API.
 */
export default function RechercheDisponibilitePage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const parametresURL = Object.fromEntries(
    CHAMPS.map((champ) => [champ, searchParams.get(champ) ?? ""])
  );
  const cleRecherche = new URLSearchParams(
    construireParams(parametresURL)
  ).toString();
  const aRecherche = Boolean(
    parametresURL.date && parametresURL.heure_debut && parametresURL.heure_fin
  );
  const anneeRecherchee = /^\d{4}/.test(parametresURL.date)
    ? parametresURL.date.slice(0, 4)
    : "";

  const [form, setForm] = useState(() => ({ ...parametresURL }));
  const [fieldErrors, setFieldErrors] = useState({});
  const [salles, setSalles] = useState([]);
  const [calendrierFeries, setCalendrierFeries] = useState({
    annee: "",
    entrees: [],
  });
  const [loading, setLoading] = useState(() => aRecherche);
  const [longLoading, setLongLoading] = useState(false);
  const [error, setError] = useState(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    if (!aRecherche) return undefined;
    const controller = new AbortController();
    let active = true;
    const params = Object.fromEntries(new URLSearchParams(cleRecherche));

    searchSallesDisponibles(params, { signal: controller.signal })
      .then((items) => {
        if (!active) return;
        setSalles(items);
        setError(null);
      })
      .catch((err) => {
        if (active && err?.code !== "ERR_CANCELED") setError(err);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [aRecherche, cleRecherche, retryKey]);

  // Récupère le calendrier férié auprès du backend ; un échec reste sans effet
  // sur la recherche de salles (information complémentaire uniquement).
  useEffect(() => {
    if (!aRecherche || !anneeRecherchee) return undefined;
    const controller = new AbortController();
    let active = true;

    getJoursFeries(anneeRecherchee, { signal: controller.signal })
      .then((entrees) => {
        if (active) setCalendrierFeries({ annee: anneeRecherchee, entrees });
      })
      .catch(() => {
        if (active)
          setCalendrierFeries({ annee: anneeRecherchee, entrees: [] });
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [aRecherche, anneeRecherchee]);

  const jourFerie =
    aRecherche && calendrierFeries.annee === anneeRecherchee
      ? (calendrierFeries.entrees.find(
          (entree) => entree.date_ferie === parametresURL.date
        ) ?? null)
      : null;

  // Message patient au-delà de 5 s, sans transformer un démarrage lent en erreur.
  useEffect(() => {
    if (!loading) return undefined;
    const timer = setTimeout(() => setLongLoading(true), 5000);
    return () => clearTimeout(timer);
  }, [loading]);

  function setField(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => {
      if (!current[name]) return current;
      const next = { ...current };
      delete next[name];
      return next;
    });
  }

  function handleSubmit(event) {
    event.preventDefault();
    const { errors, params } = validerForm(form);
    if (!params) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    setError(null);
    setLongLoading(false);
    setLoading(true);
    setRetryKey((current) => current + 1);
    setSearchParams(params);
  }

  function handleRetry() {
    setError(null);
    setLongLoading(false);
    setLoading(true);
    setRetryKey((current) => current + 1);
  }

  function handleReset() {
    setForm({ ...FORM_VIDE });
    setFieldErrors({});
    setError(null);
    setSalles([]);
    setLongLoading(false);
    setLoading(false);
    setRetryKey((current) => current + 1);
    setSearchParams({});
  }

  return (
    <div>
      <PageHeader
        eyebrow="Disponibilité"
        title="Trouver une salle disponible"
        description="Indiquez une date et une plage horaire (heure d'Alger, UTC+1) pour afficher les espaces actuellement libres."
        breadcrumbs={
          <>
            <Link to="/salles" className="hover:text-ink">
              Nos salles
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-ink">Recherche de disponibilité</span>
          </>
        }
        actions={
          <ButtonLink to="/salles" variant="secondary" size="sm">
            Voir toutes les salles
          </ButtonLink>
        }
      />

      <Card className="mb-6">
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="Date *"
              type="date"
              min={todayISO()}
              value={form.date}
              onChange={(event) => setField("date", event.target.value)}
              error={fieldErrors.date}
              required
            />
            <Input
              label="Heure de début *"
              type="time"
              value={form.heure_debut}
              onChange={(event) => setField("heure_debut", event.target.value)}
              error={fieldErrors.heure_debut}
              required
            />
            <Input
              label="Heure de fin *"
              type="time"
              value={form.heure_fin}
              onChange={(event) => setField("heure_fin", event.target.value)}
              error={fieldErrors.heure_fin}
              required
            />
          </div>

          <p className="text-xs text-muted">
            Heure d'Alger (UTC+1) — la date et le créneau sont interprétés en
            heure locale d'Algérie.
          </p>

          <div className="grid gap-4 border-t border-line pt-5 sm:grid-cols-2 lg:grid-cols-4">
            <Input
              label="Capacité minimale"
              type="number"
              min="1"
              step="1"
              value={form.capacite_min}
              onChange={(event) => setField("capacite_min", event.target.value)}
              error={fieldErrors.capacite_min}
              placeholder="Ex. 8"
            />
            <Input
              label="Recherche"
              value={form.recherche}
              onChange={(event) => setField("recherche", event.target.value)}
              maxLength={120}
              placeholder="Nom, description…"
            />
            <Input
              label="Ville"
              value={form.ville}
              onChange={(event) => setField("ville", event.target.value)}
              maxLength={100}
              placeholder="Ex. Alger"
            />
            <Input
              label="Wilaya"
              value={form.wilaya}
              onChange={(event) => setField("wilaya", event.target.value)}
              maxLength={60}
              placeholder="Ex. Alger"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" disabled={loading}>
              <Search size={15} aria-hidden="true" />
              Rechercher
            </Button>
            <Button type="button" variant="secondary" onClick={handleReset}>
              Réinitialiser
            </Button>
          </div>
        </form>
      </Card>

      {jourFerie && (
        <Alert
          variant="warning"
          title={`Jour férié : ${jourFerie.libelle}`}
          className="mb-6"
        >
          Les salles fermées les jours fériés sont exclues de cette recherche.{" "}
          {jourFerie.est_approximatif && (
            <>Date estimative à confirmer par décret officiel.</>
          )}
        </Alert>
      )}

      {loading ? (
        <div className="space-y-4">
          {longLoading && (
            <Alert variant="info" title="Le serveur démarre">
              Le serveur démarre, merci de patienter quelques instants…
            </Alert>
          )}
          <SallesGridSkeleton count={3} showHeader={false} />
        </div>
      ) : error ? (
        <ErrorBanner
          error={error}
          message={getDisponibiliteErrorMessage(error)}
          onRetry={handleRetry}
        />
      ) : !aRecherche ? (
        <Card className="flex flex-col items-center px-6 py-14 text-center">
          <span className="flex size-12 items-center justify-center rounded-card border border-line bg-canvas-soft text-ink">
            <CalendarSearch size={20} aria-hidden="true" />
          </span>
          <h2 className="mt-4 font-display text-base font-semibold text-ink">
            Choisissez votre créneau
          </h2>
          <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted">
            Sélectionnez une date, une heure de début et une heure de fin pour
            consulter les salles libres. Vous pouvez aussi affiner par capacité,
            ville ou wilaya.
          </p>
        </Card>
      ) : salles.length === 0 ? (
        <Card className="flex flex-col items-center px-6 py-14 text-center">
          <span className="flex size-12 items-center justify-center rounded-card border border-line bg-canvas-soft text-ink">
            <CalendarClock size={20} aria-hidden="true" />
          </span>
          <h2 className="mt-4 font-display text-base font-semibold text-ink">
            {jourFerie
              ? "Aucune salle ouverte ce jour férié"
              : "Aucune salle libre sur ce créneau"}
          </h2>
          <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted">
            {jourFerie
              ? "Les salles fermées les jours fériés ne sont pas proposées ce jour-là. Essayez une autre date ou élargissez vos filtres."
              : "Toutes les salles correspondant à vos critères sont occupées ou fermées sur cette plage horaire. Essayez un autre créneau ou élargissez vos filtres."}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button type="button" variant="secondary" onClick={handleReset}>
              Modifier les critères
            </Button>
            <Button type="button" variant="sand" onClick={handleRetry}>
              Réessayer
            </Button>
          </div>
        </Card>
      ) : (
        <section aria-label="Salles disponibles">
          <p className="mb-4 text-sm text-muted">
            <strong className="text-ink">
              {salles.length} salle{salles.length > 1 ? "s" : ""} disponible
              {salles.length > 1 ? "s" : ""}
            </strong>{" "}
            le {parametresURL.date} de {parametresURL.heure_debut} à{" "}
            {parametresURL.heure_fin} (heure d'Alger)
          </p>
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

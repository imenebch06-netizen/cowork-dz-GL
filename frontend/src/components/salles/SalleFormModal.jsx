import { Loader2, RefreshCw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createSalle, listEquipements, updateSalle } from "../../api/salles";
import { getErrorKind } from "../../api/errors";
import {
  getSalleErrorMessage,
  getSalleFieldErrors,
  getSalleFormErrorMessage,
} from "../../api/salleErrors";
import Alert from "../ui/Alert";
import Button from "../ui/Button";
import ErrorBanner from "../ui/ErrorBanner";
import Input from "../ui/Input";
import Modal from "../ui/Modal";
import Select from "../ui/Select";
import Textarea from "../ui/Textarea";
import { TYPE_SALLE_LABELS, formatHeure } from "./salleUtils";

const CATEGORIE_LABELS = {
  CONNECTIVITE: "Connectivité",
  AUDIOVISUEL: "Audiovisuel",
  CONFORT: "Confort",
  SERVICES: "Services",
};

const DEFAULTS = {
  nom: "",
  type_salle: "SALLE_REUNION",
  capacite: "",
  tarif_horaire: "",
  surface_m2: "",
  description: "",
  adresse: "",
  etage: "",
  ville: "",
  wilaya: "",
  latitude: "",
  longitude: "",
  heure_ouverture: "08:00",
  heure_fermeture: "20:00",
  fermee_jours_feries: true,
  est_active: true,
  equipement_ids: [],
};

function valeursInitiales(salle) {
  if (!salle) return { ...DEFAULTS };

  return {
    nom: salle.nom ?? "",
    type_salle: salle.type_salle ?? "SALLE_REUNION",
    capacite: String(salle.capacite ?? ""),
    tarif_horaire: String(salle.tarif_horaire ?? ""),
    surface_m2: salle.surface_m2 == null ? "" : String(salle.surface_m2),
    description: salle.description ?? "",
    adresse: salle.adresse ?? "",
    etage: salle.etage ?? "",
    ville: salle.ville ?? "",
    wilaya: salle.wilaya ?? "",
    latitude: salle.latitude == null ? "" : String(salle.latitude),
    longitude: salle.longitude == null ? "" : String(salle.longitude),
    heure_ouverture: formatHeure(salle.heure_ouverture) ?? "08:00",
    heure_fermeture: formatHeure(salle.heure_fermeture) ?? "20:00",
    fermee_jours_feries: Boolean(salle.fermee_jours_feries),
    est_active: Boolean(salle.est_active),
    equipement_ids: (salle.equipements ?? []).map(
      (equipement) => equipement.id
    ),
  };
}

function entierPositif(valeur) {
  return /^\d+$/.test(String(valeur).trim()) && Number(valeur) >= 1;
}

function valider(form) {
  const errors = {};

  const nom = form.nom.trim();
  if (!nom) errors.nom = "Le nom de la salle est obligatoire.";
  else if (nom.length > 120) errors.nom = "120 caractères maximum.";

  if (!entierPositif(form.capacite)) {
    errors.capacite =
      "Saisissez un nombre entier de places supérieur ou égal à 1.";
  }

  const tarif = Number(form.tarif_horaire);
  if (form.tarif_horaire === "" || !Number.isFinite(tarif) || tarif < 0) {
    errors.tarif_horaire = "Saisissez un tarif horaire supérieur ou égal à 0.";
  }

  if (
    form.surface_m2 !== "" &&
    (!entierPositif(form.surface_m2) ||
      !Number.isInteger(Number(form.surface_m2)))
  ) {
    errors.surface_m2 =
      "Saisissez une surface entière supérieure ou égale à 1 m².";
  }

  if (form.adresse.length > 255) errors.adresse = "255 caractères maximum.";
  if (form.etage.length > 30) errors.etage = "30 caractères maximum.";
  if (form.ville.length > 100) errors.ville = "100 caractères maximum.";
  if (form.wilaya.length > 60) errors.wilaya = "60 caractères maximum.";

  const avecLatitude = form.latitude.trim() !== "";
  const avecLongitude = form.longitude.trim() !== "";
  if (avecLatitude !== avecLongitude) {
    errors.non_field_errors =
      "La latitude et la longitude doivent être renseignées ensemble.";
  } else if (avecLatitude) {
    const latitude = Number(form.latitude);
    const longitude = Number(form.longitude);
    if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
      errors.latitude = "La latitude doit être comprise entre -90 et 90.";
    }
    if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
      errors.longitude = "La longitude doit être comprise entre -180 et 180.";
    }
  }

  const ouverture = /^\d{2}:\d{2}$/.test(form.heure_ouverture)
    ? form.heure_ouverture
    : null;
  const fermeture = /^\d{2}:\d{2}$/.test(form.heure_fermeture)
    ? form.heure_fermeture
    : null;
  if (!ouverture) errors.heure_ouverture = "Saisissez une heure d'ouverture.";
  if (!fermeture) errors.heure_fermeture = "Saisissez une heure de fermeture.";
  if (ouverture && fermeture && fermeture <= ouverture) {
    errors.heure_fermeture =
      "L'heure de fermeture doit être postérieure à l'heure d'ouverture.";
  }

  if (Object.keys(errors).length > 0) return { errors, payload: null };

  return {
    errors: {},
    payload: {
      nom,
      type_salle: form.type_salle,
      capacite: Number(form.capacite),
      tarif_horaire: tarif,
      surface_m2: form.surface_m2 === "" ? null : Number(form.surface_m2),
      description: form.description.trim(),
      adresse: form.adresse.trim(),
      etage: form.etage.trim(),
      ville: form.ville.trim(),
      wilaya: form.wilaya.trim(),
      latitude: avecLatitude ? Number(form.latitude) : null,
      longitude: avecLongitude ? Number(form.longitude) : null,
      heure_ouverture: `${ouverture}:00`,
      heure_fermeture: `${fermeture}:00`,
      fermee_jours_feries: form.fermee_jours_feries,
      est_active: form.est_active,
      equipement_ids: form.equipement_ids,
    },
  };
}

/**
 * Formulaire de création / modification d'une salle (US-10).
 * Monté à chaque ouverture avec une `key` (création ou id de salle) : l'état
 * est donc toujours réinitialisé proprement sans effet de synchronisation.
 * Ne jamais inclure `images` dans le payload : champ en lecture seule côté API.
 */
export default function SalleFormModal({
  salle = null,
  onClose,
  onSaved,
  onNotFound,
}) {
  const [form, setForm] = useState(() => valeursInitiales(salle));
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const lastPayloadRef = useRef(null);

  const [equipements, setEquipements] = useState([]);
  const [equipementsLoading, setEquipementsLoading] = useState(true);
  const [equipementsError, setEquipementsError] = useState(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    listEquipements({ signal: controller.signal })
      .then((items) => {
        if (active) setEquipements(items);
      })
      .catch((err) => {
        if (active && !controller.signal.aborted) setEquipementsError(err);
      })
      .finally(() => {
        if (active) setEquipementsLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [retryKey]);

  function retryEquipements() {
    setEquipementsLoading(true);
    setEquipementsError(null);
    setRetryKey((current) => current + 1);
  }

  function setField(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => {
      if (!current[name]) return current;
      const next = { ...current };
      delete next[name];
      return next;
    });
  }

  function toggleEquipement(id) {
    setForm((current) => {
      const selection = current.equipement_ids.includes(id)
        ? current.equipement_ids.filter((item) => item !== id)
        : [...current.equipement_ids, id];
      return { ...current, equipement_ids: selection };
    });
  }

  async function submit(payload) {
    if (submittingRef.current) return;
    submittingRef.current = true;
    lastPayloadRef.current = payload;
    setSubmitting(true);
    setSubmitError(null);
    setFormError(null);
    setFieldErrors({});

    try {
      const saved = salle
        ? await updateSalle(salle.id, payload)
        : await createSalle(payload);
      onSaved(saved, !salle);
    } catch (error) {
      setSubmitError(error);
      setFieldErrors(getSalleFieldErrors(error));
      setFormError(getSalleFormErrorMessage(error, "salle"));
      if (getErrorKind(error) === "not-found") onNotFound?.();
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    const { errors, payload } = valider(form);
    if (payload) {
      submit(payload);
      return;
    }
    setFieldErrors(errors);
    setFormError(errors.non_field_errors ?? null);
    setSubmitError(null);
  }

  const groupes = Object.entries(CATEGORIE_LABELS).map(
    ([categorie, libelle]) => ({
      categorie,
      libelle,
      items: equipements.filter((item) => item.categorie === categorie),
    })
  );

  return (
    <Modal
      title={salle ? `Modifier « ${salle.nom} »` : "Nouvelle salle"}
      description="Renseignez les informations et les équipements de la salle."
      onClose={onClose}
      blocking={submitting}
      size="xl"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Annuler
          </Button>
          <Button type="submit" form="salle-form" disabled={submitting}>
            {submitting && (
              <Loader2 size={15} className="animate-spin" aria-hidden="true" />
            )}
            {salle ? "Enregistrer les modifications" : "Créer la salle"}
          </Button>
        </>
      }
    >
      <form
        id="salle-form"
        onSubmit={handleSubmit}
        noValidate
        className="space-y-6"
      >
        {submitError && formError && (
          <ErrorBanner
            error={submitError}
            message={formError}
            onRetry={
              getErrorKind(submitError) === "validation"
                ? undefined
                : () => submit(lastPayloadRef.current)
            }
          />
        )}

        <div className="grid gap-5 sm:grid-cols-2">
          <Input
            label="Nom de la salle *"
            value={form.nom}
            onChange={(event) => setField("nom", event.target.value)}
            error={fieldErrors.nom}
            maxLength={120}
            placeholder="Ex. Salle de réunion Atlas"
            required
          />
          <Select
            label="Type de salle"
            value={form.type_salle}
            onChange={(event) => setField("type_salle", event.target.value)}
            error={fieldErrors.type_salle}
          >
            {Object.entries(TYPE_SALLE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </div>

        <Textarea
          label="Description"
          value={form.description}
          onChange={(event) => setField("description", event.target.value)}
          error={fieldErrors.description}
          rows={3}
          placeholder="Présentez l'espace, son ambiance et ses usages…"
        />

        <div className="grid gap-5 sm:grid-cols-3">
          <Input
            label="Capacité (places) *"
            type="number"
            min="1"
            step="1"
            value={form.capacite}
            onChange={(event) => setField("capacite", event.target.value)}
            error={fieldErrors.capacite}
            required
          />
          <Input
            label="Tarif horaire (DA) *"
            type="number"
            min="0"
            step="0.01"
            value={form.tarif_horaire}
            onChange={(event) => setField("tarif_horaire", event.target.value)}
            error={fieldErrors.tarif_horaire}
            hint="Montant en dinars algériens"
            required
          />
          <Input
            label="Surface (m²)"
            type="number"
            min="1"
            step="1"
            value={form.surface_m2}
            onChange={(event) => setField("surface_m2", event.target.value)}
            error={fieldErrors.surface_m2}
          />
        </div>

        <div className="rounded-card border border-line bg-canvas-soft/50 p-4">
          <p className="mb-3 text-sm font-semibold text-ink">
            Horaires et publication
          </p>
          <div className="grid gap-5 sm:grid-cols-2">
            <Input
              label="Ouverture"
              type="time"
              value={form.heure_ouverture}
              onChange={(event) =>
                setField("heure_ouverture", event.target.value)
              }
              error={fieldErrors.heure_ouverture}
            />
            <Input
              label="Fermeture"
              type="time"
              value={form.heure_fermeture}
              onChange={(event) =>
                setField("heure_fermeture", event.target.value)
              }
              error={fieldErrors.heure_fermeture}
            />
          </div>
          <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
            <label className="inline-flex items-center gap-2 text-sm text-body">
              <input
                type="checkbox"
                checked={form.fermee_jours_feries}
                onChange={(event) =>
                  setField("fermee_jours_feries", event.target.checked)
                }
                className="size-4 rounded-control border-line accent-ink"
              />
              Fermée les jours fériés
            </label>
            <label className="inline-flex items-center gap-2 text-sm text-body">
              <input
                type="checkbox"
                checked={form.est_active}
                onChange={(event) =>
                  setField("est_active", event.target.checked)
                }
                className="size-4 rounded-control border-line accent-ink"
              />
              Publier la salle (active)
            </label>
          </div>
        </div>

        <div className="space-y-4">
          <p className="text-sm font-semibold text-ink">Localisation</p>
          <div className="grid gap-5 sm:grid-cols-2">
            <Input
              label="Adresse"
              value={form.adresse}
              onChange={(event) => setField("adresse", event.target.value)}
              error={fieldErrors.adresse}
              maxLength={255}
              className="sm:col-span-2"
            />
            <Input
              label="Étage"
              value={form.etage}
              onChange={(event) => setField("etage", event.target.value)}
              error={fieldErrors.etage}
              maxLength={30}
            />
            <Input
              label="Ville"
              value={form.ville}
              onChange={(event) => setField("ville", event.target.value)}
              error={fieldErrors.ville}
              maxLength={100}
            />
            <Input
              label="Wilaya"
              value={form.wilaya}
              onChange={(event) => setField("wilaya", event.target.value)}
              error={fieldErrors.wilaya}
              maxLength={60}
            />
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <Input
              label="Latitude"
              type="number"
              step="any"
              min="-90"
              max="90"
              value={form.latitude}
              onChange={(event) => setField("latitude", event.target.value)}
              error={fieldErrors.latitude}
              hint="À renseigner avec la longitude"
            />
            <Input
              label="Longitude"
              type="number"
              step="any"
              min="-180"
              max="180"
              value={form.longitude}
              onChange={(event) => setField("longitude", event.target.value)}
              error={fieldErrors.longitude}
              hint="À renseigner avec la latitude"
            />
          </div>
          {(fieldErrors.non_field_errors || fieldErrors.equipement_ids) && (
            <Alert variant="error">
              {fieldErrors.non_field_errors || fieldErrors.equipement_ids}
            </Alert>
          )}
        </div>

        <fieldset>
          <legend className="mb-3 text-sm font-semibold text-ink">
            Équipements
          </legend>
          {equipementsLoading ? (
            <div
              className="flex items-center gap-2 text-sm text-muted"
              role="status"
            >
              <Loader2 size={16} className="animate-spin" aria-hidden="true" />
              Chargement des équipements…
            </div>
          ) : equipementsError ? (
            <Alert
              variant="warning"
              title="Catalogue d'équipements indisponible"
            >
              <span>
                {getSalleFormErrorMessage(equipementsError, "equipements") ??
                  getSalleErrorMessage(equipementsError, "equipements")}
              </span>
              <button
                type="button"
                onClick={retryEquipements}
                className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold underline underline-offset-2"
              >
                <RefreshCw size={12} aria-hidden="true" />
                Réessayer
              </button>
              <p className="mt-1 text-xs">
                Vous pouvez tout de même enregistrer la salle sans équipements.
              </p>
            </Alert>
          ) : equipements.length === 0 ? (
            <p className="text-sm text-muted">
              Aucun équipement disponible pour le moment.
            </p>
          ) : (
            <div className="space-y-4">
              {groupes
                .filter((groupe) => groupe.items.length > 0)
                .map((groupe) => (
                  <div key={groupe.categorie}>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-sand-deep">
                      {groupe.libelle}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {groupe.items.map((equipement) => {
                        const checked = form.equipement_ids.includes(
                          equipement.id
                        );
                        return (
                          <label
                            key={equipement.id}
                            className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                              checked
                                ? "border-ink bg-ink text-white"
                                : "border-line bg-surface text-muted hover:border-line-strong hover:text-ink"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleEquipement(equipement.id)}
                              className="sr-only"
                            />
                            {equipement.nom}
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ))}
            </div>
          )}
        </fieldset>

        <Alert variant="info">
          <span>
            Les photos se gèrent après l'enregistrement via le bouton{" "}
            <strong>Photos</strong> de la salle (URL externes uniquement).
          </span>
        </Alert>
      </form>
    </Modal>
  );
}

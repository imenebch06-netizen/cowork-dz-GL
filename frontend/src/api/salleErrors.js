import { getApiErrorMessage, getErrorKind } from "./errors";

const RESOURCE_LABELS = {
  salle: "Cette salle",
  image: "Cette image",
  equipements: "Le catalogue d'équipements",
};

/**
 * Message utilisateur contextualisé pour une erreur sur les salles ou images.
 * Complète `getApiErrorMessage` avec les cas 401/403/404/409 propres à l'US-10.
 */
export function getSalleErrorMessage(error, resource = "salle") {
  const kind = getErrorKind(error);
  const label = RESOURCE_LABELS[resource] ?? RESOURCE_LABELS.salle;

  if (kind === "unauthorized") {
    return "Votre session a expiré. Veuillez vous reconnecter pour continuer.";
  }
  if (kind === "forbidden") {
    return "Accès refusé : cette action est réservée au gestionnaire propriétaire.";
  }
  if (kind === "not-found") {
    return `${label} n'existe plus ou n'est plus accessible.`;
  }
  if (kind === "conflict") {
    return "Conflit : la ressource a été modifiée ailleurs. Rechargez la liste puis réessayez.";
  }
  if (kind === "cold-start") {
    return "L'API met trop de temps à répondre (démarrage à froid possible). Réessayez.";
  }
  if (kind === "network") {
    return "Impossible de contacter l'API. Vérifiez votre connexion puis réessayez.";
  }
  if (kind === "server") {
    return "Erreur serveur, veuillez réessayer dans quelques instants.";
  }
  if (kind === "validation") {
    return getApiErrorMessage(error, "Vérifiez les informations saisies.");
  }
  return getApiErrorMessage(error);
}

/** Normalise les valeurs d'erreurs DRF (tableau de chaînes ou chaîne simple). */
function normalizeMessages(value) {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) {
    return value.filter((item) => typeof item === "string").join(" ");
  }
  return "";
}

/**
 * Erreurs par champ pour un `400` DRF : gère les tableaux (`url: [...]`) et
 * les chaînes (`est_principale: "Cette salle possède déjà une image principale."`).
 * Exclut `non_field_errors` et `detail`, affichés dans le bandeau d'alerte.
 */
export function getSalleFieldErrors(error) {
  if (getErrorKind(error) !== "validation") return {};
  const data = error?.response?.data;
  if (!data || typeof data !== "object") return {};

  const fieldErrors = {};
  for (const [field, value] of Object.entries(data)) {
    if (field === "non_field_errors" || field === "detail") continue;
    const message = normalizeMessages(value);
    if (message) fieldErrors[field] = message;
  }
  return fieldErrors;
}

/**
 * Message à afficher dans le bandeau d'alerte d'un formulaire :
 * erreurs globales DRF (`non_field_errors`, `detail`) ou message contextualisé.
 */
export function getSalleFormErrorMessage(error, resource = "salle") {
  if (getErrorKind(error) === "validation") {
    const data = error?.response?.data;
    const general = [
      normalizeMessages(data?.non_field_errors),
      normalizeMessages(data?.detail),
    ]
      .filter(Boolean)
      .join(" ");
    return general || null;
  }
  return getSalleErrorMessage(error, resource);
}

/**
 * Message dédié à l'upload : un 503 peut signaler une configuration Cloudinary
 * absente (avec un `detail` explicite), et non un simple démarrage à froid.
 */
export function getImageUploadErrorMessage(error) {
  if (error?.response?.status === 503) {
    const detail = error.response.data?.detail;
    if (typeof detail === "string" && detail) return detail;
    return "L'hébergement des images est momentanément indisponible. Veuillez réessayer.";
  }
  return (
    getSalleFormErrorMessage(error, "image") ??
    getSalleErrorMessage(error, "image")
  );
}

const STATUS_MESSAGES = {
  400: "Vérifiez les informations saisies.",
  401: "Session expirée ou identifiants invalides.",
  403: "Accès refusé : vous n'avez pas les droits nécessaires.",
  404: "Ressource introuvable.",
  409: "Conflit : cette ressource existe déjà.",
  500: "Erreur serveur, veuillez réessayer plus tard.",
  503: "L'API est en cours de démarrage, veuillez réessayer dans quelques secondes.",
};

const NETWORK_MESSAGE =
  "Impossible de contacter l'API. Vérifiez votre connexion.";

/**
 * Classe une erreur Axios pour que les pages choisissent le bon rendu :
 * "validation" (400) · "unauthorized" (401) · "forbidden" (403) ·
 * "not-found" (404) · "conflict" (409) · "cold-start" (timeout/503/504) ·
 * "network" · "server" · "canceled" · "unknown".
 */
export function getErrorKind(error) {
  const status = error?.response?.status;
  const code = error?.code;

  if (code === "ERR_CANCELED" || error?.name === "CanceledError") {
    return "canceled";
  }
  if (
    code === "ECONNABORTED" ||
    code === "ETIMEDOUT" ||
    status === 503 ||
    status === 504
  ) {
    return "cold-start";
  }
  if (!error?.response) return "network";
  if (status === 400) return "validation";
  if (status === 401) return "unauthorized";
  if (status === 403) return "forbidden";
  if (status === 404) return "not-found";
  if (status === 409) return "conflict";
  if (status >= 500) return "server";
  return "unknown";
}

/**
 * Transforme une erreur Axios en message utilisateur compréhensible (français).
 */
export function getApiErrorMessage(
  error,
  fallback = "Une erreur est survenue."
) {
  const kind = getErrorKind(error);

  if (kind === "canceled") {
    return "Requête annulée.";
  }
  if (kind === "cold-start") {
    return "L'API met trop de temps à répondre (démarrage à froid possible).";
  }
  if (kind === "network") {
    return NETWORK_MESSAGE;
  }

  const data = error?.response?.data;

  if (kind === "validation" && data && typeof data === "object") {
    const messages = Object.values(data)
      .flat()
      .filter((message) => typeof message === "string");
    if (messages.length > 0) {
      return messages.join(" ");
    }
  }

  if (typeof data?.detail === "string" && data.detail) {
    return data.detail;
  }

  return STATUS_MESSAGES[error?.response?.status] ?? fallback;
}

/**
 * Extrait les erreurs de champs renvoyées par DRF ({ champ: ["message"] }).
 */
export function getFieldErrors(error) {
  const data = error?.response?.data;
  if (error?.response?.status !== 400 || !data || typeof data !== "object") {
    return {};
  }

  return Object.fromEntries(
    Object.entries(data)
      .filter(([, value]) => Array.isArray(value) && value.length > 0)
      .map(([field, messages]) => [field, messages.join(" ")])
  );
}

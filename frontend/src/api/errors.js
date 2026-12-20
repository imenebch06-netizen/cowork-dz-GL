const STATUS_MESSAGES = {
  400: "Vérifiez les informations saisies.",
  401: "Identifiants invalides ou session expirée.",
  403: "Accès refusé : cette page est réservée aux gestionnaires.",
  404: "Ressource introuvable.",
  409: "Conflit : cette ressource existe déjà.",
  500: "Erreur serveur, veuillez réessayer plus tard.",
};

const NETWORK_MESSAGE =
  "Impossible de contacter l'API. Vérifiez votre connexion.";

/**
 * Transforme une erreur Axios en message utilisateur compréhensible (français).
 */
export function getApiErrorMessage(
  error,
  fallback = "Une erreur est survenue."
) {
  if (error?.code === "ECONNABORTED") {
    return "L'API met trop de temps à répondre (démarrage à froid possible).";
  }

  const response = error?.response;
  if (!response) {
    return NETWORK_MESSAGE;
  }

  const data = response.data;

  if (response.status === 400 && data && typeof data === "object") {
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

  return STATUS_MESSAGES[response.status] ?? fallback;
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

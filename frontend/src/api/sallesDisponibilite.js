import client from "./client";
import { extractSalles } from "./salles";

/** Délai tolérant au démarrage à froid, propre à cette requête uniquement. */
export const DISPONIBILITE_TIMEOUT = 35000;

/**
 * Recherche les salles libres sur un créneau (date/heures en heure d'Alger,
 * Africa/Algiers, UTC+1).
 * Le client Axios partagé reste inchangé : le timeout et le signal sont
 * fournis uniquement à cette requête.
 */
export async function searchSallesDisponibles(params, { signal } = {}) {
  const { data } = await client.get("/api/salles/disponibles/", {
    params,
    signal,
    timeout: DISPONIBILITE_TIMEOUT,
  });
  return extractSalles(data);
}

/**
 * Calendrier des jours fériés algériens d'une année, fourni par le backend
 * (cache → Nager.Date → repli local) : aucune logique de calendrier côté front.
 * Chaque entrée contient `date_ferie`, `libelle`, `source`, `est_approximatif`.
 */
export async function getJoursFeries(annee, { signal } = {}) {
  const { data } = await client.get("/api/salles/jours-feries/", {
    params: { annee },
    signal,
  });
  return extractSalles(data);
}

/** Message utilisateur en français pour les erreurs de recherche (400/5xx/réseau). */
export function getDisponibiliteErrorMessage(error) {
  const status = error?.response?.status;

  if (error?.code === "ECONNABORTED" || status === 503 || !error?.response) {
    return "Le serveur met trop de temps à répondre (démarrage ou connexion). Vérifiez votre connexion puis réessayez.";
  }
  if (status === 400) {
    const data = error.response.data;
    const messages = Object.values(data ?? {})
      .flat()
      .filter((item) => typeof item === "string");
    return messages.length
      ? messages.join(" ")
      : "Vérifiez les critères de recherche (date et horaires).";
  }
  if (status >= 500) {
    return "Le service de recherche est momentanément indisponible. Veuillez réessayer.";
  }
  return "Une erreur est survenue lors de la recherche. Veuillez réessayer.";
}

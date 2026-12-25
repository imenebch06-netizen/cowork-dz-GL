/** Utilitaires de présentation alignés sur les champs de SalleSerializer. */

export const TYPE_SALLE_LABELS = {
  OPEN_SPACE: "Open space",
  BOX_REVISION: "Box de révision",
  SALLE_REUNION: "Salle de réunion",
  BUREAU_PRIVE: "Bureau privé",
  SALLE_CONFERENCE: "Salle de conférence",
};

/** Formate un tarif horaire décimal en dinars algériens. */
export function formatTarifHoraire(tarif) {
  if (tarif == null || tarif === "") return null;
  const value = Number(tarif);
  if (!Number.isFinite(value)) return null;
  return `${new Intl.NumberFormat("fr-FR", {
    maximumFractionDigits: value % 1 === 0 ? 0 : 2,
  }).format(value)} DA`;
}

/** "08:00:00" → "08:00" ; renvoie null si absent. */
export function formatHeure(heure) {
  if (!heure) return null;
  return String(heure).slice(0, 5);
}

/** Trie les images : principale d'abord, puis ordre croissant. */
export function trierImages(images) {
  return [...(images ?? [])].sort((a, b) => {
    if (Boolean(a.est_principale) !== Boolean(b.est_principale)) {
      return a.est_principale ? -1 : 1;
    }
    return (a.ordre ?? 0) - (b.ordre ?? 0);
  });
}

export function getImagePrincipale(salle) {
  return trierImages(salle?.images)[0] ?? null;
}

/** Adresse lisible à partir des champs adresse / ville / wilaya / étage. */
export function formatLocalisation(salle, avecEtage = false) {
  const parties = [
    avecEtage && salle?.etage ? salle.etage : null,
    salle?.adresse,
    salle?.ville,
    salle?.wilaya,
  ].filter(Boolean);
  return [...new Set(parties)].join(", ");
}

export function getOpenStreetMapUrl(latitude, longitude) {
  if (latitude == null || longitude == null) return null;
  const lat = encodeURIComponent(String(latitude));
  const lon = encodeURIComponent(String(longitude));
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=16/${lat}/${lon}`;
}

/** URL externe http(s) valide et dans la limite de 500 caractères. */
export function isValidImageUrl(value) {
  const url = String(value ?? "").trim();
  if (!url || url.length > 500) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export const FORMATS_IMAGE_ACCEPTES = ["image/jpeg", "image/png", "image/webp"];
export const ACCEPT_IMAGE = FORMATS_IMAGE_ACCEPTES.join(",");
export const TAILLE_MAX_IMAGE = 5 * 1024 * 1024; // 5 Mo

const EXTENSION_IMAGE_AUTORISEE = /\.(jpe?g|png|webp)$/i;

/** Validation côté client avant l'envoi d'un fichier (format + taille). */
export function validerFichierImage(file) {
  if (!file) return "Sélectionnez une image à envoyer.";
  if (
    !FORMATS_IMAGE_ACCEPTES.includes(file.type) ||
    !EXTENSION_IMAGE_AUTORISEE.test(file.name ?? "")
  ) {
    return "Format non pris en charge : utilisez une image JPEG, PNG ou WEBP.";
  }
  if (file.size === 0) return "Le fichier image est vide.";
  if (file.size > TAILLE_MAX_IMAGE) {
    return "Le fichier dépasse la taille maximale de 5 Mo.";
  }
  return null;
}

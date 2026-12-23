import { getImagePrincipale } from "../salles/salleUtils";

/** Créneaux horaires affichés dans le panneau de disponibilités (8h → 18h). */
export const DEMO_SLOTS = [
  "08:00",
  "09:00",
  "10:00",
  "11:00",
  "12:00",
  "13:00",
  "14:00",
  "15:00",
  "16:00",
  "17:00",
];

/** Images locales utilisées comme visuel de repli pour les cartes. */
export const FALLBACK_ROOM_IMAGES = [
  "/img/space-etude.jpg",
  "/img/space-reunion.jpg",
  "/img/space-atelier.jpg",
  "/img/space-lounge.jpg",
];

/**
 * Données de démonstration utilisées quand l'API ne renvoie aucune salle
 * (ou si elle est indisponible). Toujours affichées avec la mention « Aperçu ».
 */
export const DEMO_ROOMS = [
  {
    id: "demo-lumiere",
    nom: "Salle Lumière",
    ville: "Béjaïa",
    capacite: 8,
    equipements: ["Wi-Fi", "Tableau blanc", "Prises électriques"],
    image: "/img/space-etude.jpg",
  },
  {
    id: "demo-box",
    nom: "Box Studieux",
    ville: "Alger",
    capacite: 4,
    equipements: ["Wi-Fi", "Écran", "Casque"],
    image: "/img/space-reunion.jpg",
  },
  {
    id: "demo-atelier",
    nom: "Atelier Collaboratif",
    ville: "Oran",
    capacite: 12,
    equipements: ["Wi-Fi", "Écran", "Paperboard"],
    image: "/img/space-atelier.jpg",
  },
  {
    id: "demo-targa",
    nom: "Bureau Privé Targa",
    ville: "Béjaïa",
    capacite: 6,
    equipements: ["Wi-Fi", "Bureau", "Climatisation"],
    image: "/img/space-lounge.jpg",
  },
];

/**
 * Aperçu indicatif des créneaux : `true` = libre, `false` = occupé.
 * Il n'existe pas encore d'endpoint public de disponibilités en temps réel.
 */
export const DEMO_AVAILABILITY = [
  [true, true, false, true, true, false, true, true, false, true],
  [true, false, false, true, true, true, false, true, true, false],
  [false, true, true, true, false, true, true, false, true, true],
  [true, true, true, false, false, true, true, true, false, true],
];

export function isRoomSlotFree(roomIndex, slotIndex) {
  const row =
    DEMO_AVAILABILITY[roomIndex % DEMO_AVAILABILITY.length] ??
    DEMO_AVAILABILITY[0];
  return Boolean(row?.[slotIndex]);
}

/**
 * Harmonise une salle (API ou démo) pour les composants d'accueil.
 * Les salles de démo sont marquées `__demo` pour ne pas pointer vers une fiche
 * inexistante dans le catalogue.
 */
export function normalizeHomeRoom(room, index, { demo = false } = {}) {
  const fallbackImage =
    FALLBACK_ROOM_IMAGES[index % FALLBACK_ROOM_IMAGES.length];

  if (demo) {
    return {
      ...room,
      image: room.image ?? fallbackImage,
      equipements: room.equipements ?? [],
      __demo: true,
    };
  }

  const equipements = (room.equipements ?? [])
    .map((equipement) =>
      typeof equipement === "string" ? equipement : equipement?.nom
    )
    .filter(Boolean);

  return {
    ...room,
    nom: room.nom || "Salle",
    ville: room.ville || room.wilaya || "",
    capacite: room.capacite,
    equipements,
    image: getImagePrincipale(room)?.url || fallbackImage,
    __demo: false,
  };
}

export function getDemoHomeRooms() {
  return DEMO_ROOMS.map((room, index) =>
    normalizeHomeRoom(room, index, { demo: true })
  );
}

import client from "./client";

export async function fetchMesReservations(params = {}) {
  const { data } = await client.get("/api/reservations/mes-reservations/", {
    params,
  });
  return data;
}

export async function fetchReservations(params = {}, config = {}) {
  const { data } = await client.get("/api/reservations/", {
    params,
    ...config,
  });
  return data;
}

/** Statistiques agrégées des réservations visibles par le gestionnaire. */
export async function fetchTableauBordReservations(config = {}) {
  const { data } = await client.get(
    "/api/reservations/tableau-de-bord/",
    config
  );
  return data;
}

/** Crée une réservation (JWT requis côté API). */
export async function creerReservation({ salle, debut, fin }) {
  const { data } = await client.post("/api/reservations/", {
    salle,
    debut,
    fin,
  });
  return data;
}

/** Aperçu du tarif calculé par l'API, sans écriture en base. */
export async function fetchApercuTarif({ salle, debut, fin }, config = {}) {
  const { data } = await client.get("/api/reservations/apercu-tarif/", {
    params: { salle, debut, fin },
    ...config,
  });
  return data;
}

/** Annule une réservation à venir appartenant à l'utilisateur connecté. */
export async function annulerReservation(id) {
  const { data } = await client.post(`/api/reservations/${id}/annuler/`);
  return data;
}

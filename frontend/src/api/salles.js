import client from "./client";

/**
 * Extrait une liste d'une réponse DRF :
 * - tableau simple (pagination désactivée, configuration actuelle),
 * - ou objet paginé `{ count, next, previous, results }`.
 */
export function extractSalles(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  return [];
}

export async function listSalles(params, config = {}) {
  const { data } = await client.get("/api/salles/", { params, ...config });
  return extractSalles(data);
}

export async function getSalle(id, config = {}) {
  const { data } = await client.get(`/api/salles/${id}/`, config);
  return data;
}

export async function listMesSalles(config = {}) {
  const { data } = await client.get("/api/salles/mes-salles/", config);
  return extractSalles(data);
}

export async function listEquipements(config = {}) {
  const { data } = await client.get("/api/equipements/", config);
  return extractSalles(data);
}

export async function createSalle(payload, config = {}) {
  const { data } = await client.post("/api/salles/", payload, config);
  return data;
}

export async function updateSalle(id, payload, config = {}) {
  const { data } = await client.patch(`/api/salles/${id}/`, payload, config);
  return data;
}

export async function deleteSalle(id, config = {}) {
  await client.delete(`/api/salles/${id}/`, config);
}

export async function listSalleImages(salleId, config = {}) {
  const { data } = await client.get(`/api/salles/${salleId}/images/`, config);
  return extractSalles(data);
}

export async function createSalleImage(salleId, payload, config = {}) {
  const { data } = await client.post(
    `/api/salles/${salleId}/images/`,
    payload,
    config
  );
  return data;
}

/**
 * Envoie une photo en multipart vers Cloudinary via le backend.
 * `Content-Type` est explicitement retiré : le client HTTP/navigateur doit
 * définir `multipart/form-data` avec son boundary, jamais `application/json`.
 */
export async function uploadSalleImage(salleId, formData, config = {}) {
  const { data } = await client.post(
    `/api/salles/${salleId}/images/upload/`,
    formData,
    { ...config, headers: { ...config.headers, "Content-Type": undefined } }
  );
  return data;
}

export async function updateSalleImage(salleId, imageId, payload, config = {}) {
  const { data } = await client.patch(
    `/api/salles/${salleId}/images/${imageId}/`,
    payload,
    config
  );
  return data;
}

export async function deleteSalleImage(salleId, imageId, config = {}) {
  await client.delete(`/api/salles/${salleId}/images/${imageId}/`, config);
}

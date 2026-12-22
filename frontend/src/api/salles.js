import client from "./client";

/**
 * Extrait la liste des salles d'une réponse DRF :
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

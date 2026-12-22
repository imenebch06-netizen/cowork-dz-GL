import client from "./client";

export async function fetchUtilisateurs(params = {}) {
  const { data } = await client.get("/api/utilisateurs/", { params });
  return data;
}

export async function fetchUtilisateur(id) {
  const { data } = await client.get(`/api/utilisateurs/${id}/`);
  return data;
}

export async function createUtilisateur(payload) {
  const { data } = await client.post("/api/utilisateurs/", payload);
  return data;
}

export async function updateUtilisateur(id, payload) {
  const { data } = await client.patch(`/api/utilisateurs/${id}/`, payload);
  return data;
}

export async function deleteUtilisateur(id) {
  await client.delete(`/api/utilisateurs/${id}/`);
}

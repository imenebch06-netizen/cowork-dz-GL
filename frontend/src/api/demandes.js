import client from "./client";

export async function fetchDemandes(params = {}) {
  const { data } = await client.get("/api/demandes-gestionnaire/", { params });
  return data;
}

export async function createDemande(registreCommerce) {
  const formData = new FormData();
  formData.append("registre_commerce", registreCommerce);
  const { data } = await client.post("/api/demandes-gestionnaire/", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}

export async function approuverDemande(id) {
  const { data } = await client.post(
    `/api/demandes-gestionnaire/${id}/approuver/`
  );
  return data;
}

export async function refuserDemande(id, motifRefus) {
  const { data } = await client.post(
    `/api/demandes-gestionnaire/${id}/refuser/`,
    { motif_refus: motifRefus }
  );
  return data;
}

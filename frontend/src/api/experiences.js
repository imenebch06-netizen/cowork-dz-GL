import client from "./client";

export async function fetchExperiences() {
  const { data } = await client.get("/api/experiences/");
  return data;
}

export async function createExperience(payload) {
  const { data } = await client.post("/api/experiences/", payload);
  return data;
}

export async function updateExperience(id, payload) {
  const { data } = await client.patch(`/api/experiences/${id}/`, payload);
  return data;
}

export async function deleteExperience(id) {
  await client.delete(`/api/experiences/${id}/`);
}

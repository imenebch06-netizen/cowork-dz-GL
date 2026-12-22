import client from "./client";

export async function fetchAdministrationStats() {
  const { data } = await client.get("/api/administration/statistiques/");
  return data;
}

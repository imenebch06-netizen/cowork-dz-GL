import client from "./client";

/**
 * Vérifie que l'API est joignable (utile contre le cold start de Render).
 */
export async function checkHealth() {
  const { data } = await client.get("/api/health/", { timeout: 8000 });
  return data?.status === "ok";
}

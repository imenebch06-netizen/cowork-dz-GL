import client from "./client";

export async function fetchMesReservations(params = {}) {
  const { data } = await client.get("/api/reservations/mes-reservations/", {
    params,
  });
  return data;
}

export async function fetchReservations(params = {}) {
  const { data } = await client.get("/api/reservations/", { params });
  return data;
}

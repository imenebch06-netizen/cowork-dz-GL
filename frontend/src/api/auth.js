import client from "./client";

export async function register(payload) {
  const { data } = await client.post("/api/auth/register/", payload);
  return data;
}

export async function login(email, password) {
  const { data } = await client.post("/api/auth/login/", { email, password });
  return data;
}

export async function fetchMe() {
  const { data } = await client.get("/api/auth/me/");
  return data;
}

export async function updateMe(payload) {
  const { data } = await client.patch("/api/auth/me/", payload);
  return data;
}

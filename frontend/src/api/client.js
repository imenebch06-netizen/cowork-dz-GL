import axios from "axios";
import { emit } from "./events";
import {
  clearSession,
  getAccessToken,
  getRefreshToken,
  saveSession,
} from "./session";

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

const client = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: { "Content-Type": "application/json" },
});

let unauthorizedHandler = null;

/** Enregistré par AuthProvider : purge la session côté client. */
export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

client.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshPromise = null;

async function refreshAccessToken() {
  const refresh = getRefreshToken();
  if (!refresh) return null;

  try {
    const { data } = await axios.post(`${BASE_URL}/api/auth/refresh/`, {
      refresh,
    });
    saveSession({ access: data.access });
    return data.access;
  } catch {
    clearSession();
    return null;
  }
}

client.interceptors.response.use(
  (response) => {
    emit({ type: "api-ok" });
    return response;
  },
  async (error) => {
    const request = error.config;
    const status = error.response?.status;

    // Cold start / coupure : timeout, erreur réseau ou 503 de Render.
    if (!error.response || status === 503) {
      emit({ type: "api-unavailable" });
    }

    const isAuthUrl = request?.url?.includes("/auth/");

    if (
      status === 401 &&
      request &&
      !request._retriedAfterRefresh &&
      !isAuthUrl &&
      getRefreshToken()
    ) {
      request._retriedAfterRefresh = true;
      refreshPromise = refreshPromise ?? refreshAccessToken();
      const accessToken = await refreshPromise;
      refreshPromise = null;

      if (accessToken) {
        request.headers.Authorization = `Bearer ${accessToken}`;
        return client(request);
      }
    }

    // Session définitivement expirée : déconnexion + redirection /login
    // (ProtectedRoute déclenche la redirection dès que l'utilisateur est null).
    if (status === 401 && !isAuthUrl) {
      clearSession();
      unauthorizedHandler?.();
      emit({ type: "unauthorized" });
    }

    return Promise.reject(error);
  }
);

export default client;

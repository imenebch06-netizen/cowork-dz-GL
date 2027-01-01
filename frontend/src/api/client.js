import axios from "axios";
import { emit } from "./events";
import {
  clearSession,
  getAccessToken,
  getRefreshToken,
  saveSession,
} from "./session";

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

const REQUEST_TIMEOUT_MS = 15000;
const REFRESH_TIMEOUT_MS = 15000;
const SLOW_REQUEST_MS = 6000;

// Seules ces routes ne doivent jamais tenter de renouveler le jeton :
// `/api/auth/me/` reste éligible au refresh comme les autres routes protégées.
const NO_REFRESH_PATHS = ["/auth/login/", "/auth/register/", "/auth/refresh/"];

const client = axios.create({
  baseURL: BASE_URL,
  timeout: REQUEST_TIMEOUT_MS,
  headers: { "Content-Type": "application/json" },
});

let unauthorizedHandler = null;

/** Enregistré par AuthProvider : purge la session côté client. */
export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

function isCanceled(error) {
  return axios.isCancel(error) || error?.code === "ERR_CANCELED";
}

function clearSlowTimer(config) {
  if (config?._slowTimer) {
    clearTimeout(config._slowTimer);
    config._slowTimer = null;
  }
}

function isTransientError(error) {
  const status = error?.response?.status;
  return !error?.response || status === 503 || status >= 500;
}

client.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  // API lente (cold start Render) : signale le réveil dès 6 s sans attendre
  // l'expiration du timeout, puis le bandeau disparaît dès qu'une réponse arrive.
  clearSlowTimer(config);
  config._slowTimer = setTimeout(() => {
    emit({ type: "api-unavailable" });
  }, SLOW_REQUEST_MS);

  return config;
});

let refreshPromise = null;

async function refreshAccessToken() {
  const refresh = getRefreshToken();
  if (!refresh) return { accessToken: null, transientError: null };

  try {
    const { data } = await axios.post(
      `${BASE_URL}/api/auth/refresh/`,
      { refresh },
      { timeout: REFRESH_TIMEOUT_MS }
    );
    saveSession({ access: data.access });
    return { accessToken: data.access, transientError: null };
  } catch (refreshError) {
    if (isCanceled(refreshError)) {
      return { accessToken: null, transientError: refreshError };
    }
    if (isTransientError(refreshError)) {
      // Coupure réseau / cold start : on conserve la session et on laisse
      // l'utilisateur réessayer une fois l'API réveillée.
      emit({ type: "api-unavailable" });
      return { accessToken: null, transientError: refreshError };
    }
    clearSession();
    return { accessToken: null, transientError: null };
  }
}

client.interceptors.response.use(
  (response) => {
    clearSlowTimer(response.config);
    emit({ type: "api-ok" });
    return response;
  },
  async (error) => {
    const request = error.config;
    clearSlowTimer(request);

    // Requête annulée volontairement (démontage, debounce, navigation) :
    // ce n'est pas une panne API, ne pas déclencher le bandeau cold start.
    if (isCanceled(error)) {
      return Promise.reject(error);
    }

    const status = error.response?.status;

    // Cold start / coupure : timeout, erreur réseau ou 503/504 de Render.
    if (!error.response || status === 503 || status === 504) {
      emit({ type: "api-unavailable" });
    }

    const skipRefresh =
      !request || NO_REFRESH_PATHS.some((path) => request.url?.includes(path));

    if (
      status === 401 &&
      request &&
      !request._retriedAfterRefresh &&
      !skipRefresh &&
      getRefreshToken()
    ) {
      request._retriedAfterRefresh = true;
      refreshPromise =
        refreshPromise ??
        refreshAccessToken().finally(() => {
          refreshPromise = null;
        });
      const { accessToken, transientError } = await refreshPromise;

      if (accessToken) {
        request.headers = request.headers ?? {};
        request.headers.Authorization = `Bearer ${accessToken}`;
        return client(request);
      }
      if (transientError) {
        return Promise.reject(transientError);
      }
    }

    // Session définitivement expirée : déconnexion + redirection /login
    // (ProtectedRoute déclenche la redirection dès que l'utilisateur est null).
    if (status === 401 && !skipRefresh) {
      clearSession();
      unauthorizedHandler?.();
      emit({ type: "unauthorized" });
    }

    return Promise.reject(error);
  }
);

export default client;

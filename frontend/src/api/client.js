import axios from "axios";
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
  (response) => response,
  async (error) => {
    const request = error.config;
    const status = error.response?.status;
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

    return Promise.reject(error);
  }
);

export default client;

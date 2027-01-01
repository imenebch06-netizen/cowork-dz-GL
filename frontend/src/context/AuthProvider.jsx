import { useCallback, useEffect, useMemo, useState } from "react";
import {
  fetchMe,
  login as loginRequest,
  register as registerRequest,
} from "../api/auth";
import { setUnauthorizedHandler } from "../api/client";
import { getErrorKind } from "../api/errors";
import {
  clearSession,
  getStoredUser,
  hasSession,
  saveSession,
  saveUser,
} from "../api/session";
import { AuthContext } from "./auth-context";

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getStoredUser());
  const [loading, setLoading] = useState(() => hasSession());

  // 401 définitif (refresh refusé) : purge locale, ProtectedRoute redirige.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSession();
      setUser(null);
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  useEffect(() => {
    if (!hasSession()) return;

    let cancelled = false;

    fetchMe()
      .then((me) => {
        if (!cancelled) {
          saveUser(me);
          setUser(me);
        }
      })
      .catch((error) => {
        if (cancelled) return;
        // Un cold start / une coupure réseau ne doit pas déconnecter :
        // on conserve l'utilisateur stocké et les pages affichent leur erreur.
        if (getErrorKind(error) === "unauthorized") {
          clearSession();
          setUser(null);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (email, password) => {
    const session = await loginRequest(email, password);
    saveSession(session);
    setUser(session.user);
    return session.user;
  }, []);

  const register = useCallback(async (payload) => {
    return await registerRequest(payload);
  }, []);

  const logout = useCallback(() => {
    clearSession();
    setUser(null);
  }, []);

  const updateUser = useCallback((nextUser) => {
    if (!nextUser) return;
    saveUser(nextUser);
    setUser(nextUser);
  }, []);

  const refreshUser = useCallback(async () => {
    const me = await fetchMe();
    saveUser(me);
    setUser(me);
    return me;
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      isGestionnaire: user?.role === "GESTIONNAIRE",
      isStaff: Boolean(user?.is_staff || user?.is_superuser),
      isAdmin: Boolean(
        user?.role === "ADMIN" || user?.is_staff || user?.is_superuser
      ),
      role: user?.role ?? null,
      login,
      register,
      logout,
      updateUser,
      refreshUser,
    }),
    [user, loading, login, register, logout, updateUser, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

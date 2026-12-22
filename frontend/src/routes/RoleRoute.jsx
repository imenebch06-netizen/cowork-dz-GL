import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/auth-context";
import Spinner from "../components/ui/Spinner";
import AccessDeniedPage from "../pages/AccessDeniedPage";

/**
 * Protège une route selon le rôle :
 * - sans session → /login (avec retour prévu) ;
 * - rôle insuffisant → écran 403 propre (pas de page blanche) ;
 * - `staff` exige en plus un compte staff/superuser ;
 * - OK → contenu.
 *
 * <RoleRoute roles={["GESTIONNAIRE"]}>…</RoleRoute>
 */
export default function RoleRoute({ roles = [], staff = false, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <Spinner label="Vérification des droits…" />;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (roles.length > 0 && !roles.includes(user.role)) {
    return <AccessDeniedPage />;
  }

  if (staff && !user.is_staff && !user.is_superuser) {
    return <AccessDeniedPage />;
  }

  return children;
}

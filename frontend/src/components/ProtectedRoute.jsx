import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/auth-context";
import AccessDeniedPage from "../pages/AccessDeniedPage";
import Spinner from "./Spinner";

export default function ProtectedRoute({
  children,
  requireGestionnaire = false,
}) {
  const { user, loading, isGestionnaire } = useAuth();
  const location = useLocation();

  if (loading) {
    return <Spinner label="Vérification de la session…" />;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (requireGestionnaire && !isGestionnaire) {
    return <AccessDeniedPage />;
  }

  return children;
}

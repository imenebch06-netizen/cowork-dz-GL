import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/auth-context";
import Spinner from "../components/ui/Spinner";

/** Protège une route : session obligatoire, sinon redirection /login. */
export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <Spinner label="Vérification de la session…" />;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  return children;
}

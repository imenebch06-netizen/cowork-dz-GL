import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/auth-context";
import ApiStatus from "./ApiStatus";

const linkClasses = ({ isActive }) =>
  `rounded px-3 py-2 text-sm font-medium transition ${
    isActive ? "bg-blue-700 text-white" : "text-slate-700 hover:bg-slate-200"
  }`;

export default function Layout() {
  const { isAuthenticated, isGestionnaire, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/");
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-slate-200 bg-white">
        <nav className="mx-auto flex max-w-5xl flex-wrap items-center gap-2 px-4 py-3">
          <Link to="/" className="mr-auto text-lg font-bold text-blue-700">
            DZ-Cowork
          </Link>
          <NavLink to="/" className={linkClasses} end>
            Accueil
          </NavLink>
          {isGestionnaire && (
            <NavLink to="/gestion" className={linkClasses}>
              Espace gestionnaire
            </NavLink>
          )}
          {isAuthenticated ? (
            <>
              <span className="px-2 text-sm text-slate-600">
                {isGestionnaire ? "Gestionnaire" : "Étudiant"}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                Déconnexion
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className={linkClasses}>
                Connexion
              </NavLink>
              <NavLink to="/register" className={linkClasses}>
                Inscription
              </NavLink>
            </>
          )}
        </nav>
        <ApiStatus />
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-white px-4 py-4 text-center text-sm text-slate-500">
        DZ-Cowork — Plateforme de gestion et de réservation de salles
      </footer>
    </div>
  );
}

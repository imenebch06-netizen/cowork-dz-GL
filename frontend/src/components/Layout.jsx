import { LogOut, LayoutDashboard, Home, LogIn, UserPlus } from "lucide-react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/auth-context";
import ApiStatus from "./ApiStatus";

function linkClass({ isActive }) {
  return isActive ? "nav-link nav-link-active" : "nav-link";
}

export default function Layout() {
  const { isAuthenticated, isGestionnaire, user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/");
  }

  const initial = (user?.prenom || user?.email || "?").charAt(0).toUpperCase();

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/85 backdrop-blur-md">
        <nav className="mx-auto flex max-w-5xl flex-wrap items-center gap-2 px-4 py-3">
          <Link
            to="/"
            className="mr-auto flex items-center gap-2.5 font-display text-lg font-extrabold tracking-tight text-slate-900"
          >
            <span className="bg-brand-gradient flex size-9 items-center justify-center rounded-xl text-sm font-extrabold text-white shadow-brand">
              DZ
            </span>
            <span>
              DZ<span className="text-brand-gradient">Cowork</span>
            </span>
          </Link>

          <NavLink to="/" className={linkClass} end>
            <Home size={15} aria-hidden="true" />
            Accueil
          </NavLink>

          {isGestionnaire && (
            <NavLink to="/gestion" className={linkClass}>
              <LayoutDashboard size={15} aria-hidden="true" />
              Gestion
            </NavLink>
          )}

          {isAuthenticated ? (
            <div className="flex items-center gap-2">
              <span className="hidden items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pl-1 pr-3 sm:flex">
                <span className="bg-brand-gradient flex size-7 items-center justify-center rounded-full text-xs font-bold text-white">
                  {initial}
                </span>
                <span className="text-xs font-semibold text-slate-700">
                  {user?.prenom || user?.email}
                </span>
                <span
                  className={
                    isGestionnaire ? "badge badge-brand" : "badge badge-neutral"
                  }
                >
                  {isGestionnaire ? "Gestionnaire" : "Étudiant"}
                </span>
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="btn btn-ghost"
                title="Se déconnecter"
              >
                <LogOut size={15} aria-hidden="true" />
                <span className="hidden sm:inline">Déconnexion</span>
              </button>
            </div>
          ) : (
            <>
              <NavLink to="/login" className={linkClass}>
                <LogIn size={15} aria-hidden="true" />
                Connexion
              </NavLink>
              <NavLink to="/register" className="btn btn-primary">
                <UserPlus size={15} aria-hidden="true" />
                Inscription
              </NavLink>
            </>
          )}
        </nav>
        <ApiStatus />
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200/70 bg-white/70 px-4 py-6 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 text-sm text-slate-500">
          <span className="font-semibold text-slate-700">DZ-Cowork</span>
          <span>
            Plateforme de gestion et de réservation de salles — Algérie
          </span>
        </div>
      </footer>
    </div>
  );
}

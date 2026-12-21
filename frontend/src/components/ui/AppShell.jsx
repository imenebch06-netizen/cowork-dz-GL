import { LayoutDashboard, LogIn, LogOut, UserPlus } from "lucide-react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/auth-context";
import Badge from "./Badge";
import ColdStartBanner from "./ColdStartBanner";

function navClass({ isActive }) {
  return [
    "relative inline-flex items-center gap-1.5 px-1 py-2 text-sm transition duration-150",
    isActive ? "font-semibold text-ink" : "text-muted hover:text-ink",
  ].join(" ");
}

function navIndicator({ isActive }) {
  return isActive ? "absolute inset-x-0 -bottom-px h-0.5 bg-ink" : "";
}

export default function AppShell() {
  const { isAuthenticated, isGestionnaire, user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/");
  }

  const initial = (user?.prenom || user?.email || "?").charAt(0).toUpperCase();

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-line bg-canvas/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[var(--dz-container)] items-center gap-6 px-5">
          <Link
            to="/"
            className="flex items-center gap-2.5 font-display text-[0.9375rem] font-extrabold tracking-tight text-ink"
          >
            <span className="flex size-8 items-center justify-center rounded-control bg-ink text-[0.6875rem] font-bold text-white">
              DZ
            </span>
            DZ‑Cowork
          </Link>

          <nav className="flex flex-1 items-center gap-5">
            <NavLink to="/" end className={navClass}>
              {({ isActive }) => (
                <>
                  Accueil
                  <span className={navIndicator({ isActive })} />
                </>
              )}
            </NavLink>

            {isGestionnaire && (
              <NavLink to="/gestion" className={navClass}>
                {({ isActive }) => (
                  <>
                    <LayoutDashboard size={14} aria-hidden="true" />
                    Gestion
                    <span className={navIndicator({ isActive })} />
                  </>
                )}
              </NavLink>
            )}
          </nav>

          {isAuthenticated ? (
            <div className="flex items-center gap-3">
              <span className="hidden items-center gap-2 sm:flex">
                <span className="flex size-7 items-center justify-center rounded-full bg-sand-soft text-[0.6875rem] font-bold text-sand-deep">
                  {initial}
                </span>
                <span className="text-sm text-body">{user?.prenom}</span>
                <Badge variant={isGestionnaire ? "ink" : "sand"}>
                  {isGestionnaire ? "Gestionnaire" : "Étudiant"}
                </Badge>
              </span>
              <button
                type="button"
                onClick={handleLogout}
                title="Se déconnecter"
                className="inline-flex h-9 items-center gap-2 rounded-full border border-line bg-surface px-3.5 text-sm text-muted transition duration-150 hover:border-line-strong hover:text-ink"
              >
                <LogOut size={15} aria-hidden="true" />
                <span className="hidden md:inline">Déconnexion</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <NavLink
                to="/login"
                className="inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-sm text-muted transition hover:text-ink"
              >
                <LogIn size={15} aria-hidden="true" />
                Connexion
              </NavLink>
              <NavLink
                to="/register"
                className="inline-flex h-9 items-center gap-2 rounded-full bg-ink px-4 text-sm font-medium text-white transition hover:bg-ink-soft"
              >
                <UserPlus size={15} aria-hidden="true" />
                Inscription
              </NavLink>
            </div>
          )}
        </div>

        <ColdStartBanner />
      </header>

      <main className="mx-auto w-full max-w-[var(--dz-container)] flex-1 px-5 py-10">
        <Outlet />
      </main>

      <footer className="border-t border-line bg-canvas-soft">
        <div className="mx-auto flex max-w-[var(--dz-container)] flex-wrap items-center justify-between gap-3 px-5 py-6 text-xs text-muted">
          <span className="font-semibold text-ink">DZ‑Cowork</span>
          <span>
            Plateforme de gestion et de réservation de salles — Algérie
          </span>
        </div>
      </footer>
    </div>
  );
}

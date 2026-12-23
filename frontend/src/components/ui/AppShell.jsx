import {
  Building2,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  ShieldCheck,
  UserPlus,
  UserRound,
  X,
} from "lucide-react";
import { useState } from "react";
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { useAuth } from "../../context/auth-context";
import ColdStartBanner from "./ColdStartBanner";
import SiteFooter from "./SiteFooter";

function desktopNavClass({ isActive }) {
  return [
    "relative inline-flex items-center gap-1.5 border-b-2 pb-1 text-sm transition duration-200 ease-out focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta focus-visible:ring-offset-4 focus-visible:ring-offset-ivory",
    isActive
      ? "border-terracotta font-medium text-coal"
      : "border-transparent text-warm-muted hover:text-coal",
  ].join(" ");
}

function mobileNavClass({ isActive }) {
  return [
    "flex items-center gap-2.5 rounded-xl border-l-2 px-3 py-2.5 text-sm transition duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta focus-visible:ring-offset-2 focus-visible:ring-offset-ivory",
    isActive
      ? "border-terracotta bg-forest/5 font-medium text-coal"
      : "border-transparent text-warm-muted hover:bg-forest/5 hover:text-coal",
  ].join(" ");
}

const LINK_BASE =
  "inline-flex items-center gap-1.5 text-sm transition duration-200 ease-out focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta focus-visible:ring-offset-4 focus-visible:ring-offset-ivory";

export default function AppShell() {
  const { isAuthenticated, isGestionnaire, isAdmin, user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpenPath, setMobileOpenPath] = useState(null);
  const mobileOpen = mobileOpenPath === location.pathname;

  function toggleMobileMenu() {
    setMobileOpenPath(mobileOpen ? null : location.pathname);
  }

  function closeMobileMenu() {
    setMobileOpenPath(null);
  }

  function handleLogout() {
    logout();
    navigate("/");
    closeMobileMenu();
  }

  const initial = (user?.prenom || user?.email || "?").charAt(0).toUpperCase();
  const roleLabel = isAdmin
    ? "Administrateur"
    : isGestionnaire
      ? "Gestionnaire"
      : "Étudiant";

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-warm-line bg-ivory/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[var(--dz-container)] items-center gap-8 px-5">
          <Link
            to="/"
            className="flex items-center gap-2.5 rounded-sm font-editorial text-lg font-semibold tracking-tight text-coal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta focus-visible:ring-offset-4 focus-visible:ring-offset-ivory"
          >
            <span
              aria-hidden="true"
              className="flex size-8 items-end justify-center rounded-t-full rounded-b-md bg-forest pb-1.5 text-[0.625rem] font-sans font-bold tracking-wide text-white"
            >
              DZ
            </span>
            DZ‑Cowork
          </Link>

          <nav
            aria-label="Navigation principale"
            className="hidden flex-1 items-center gap-6 md:flex"
          >
            <NavLink to="/" end className={desktopNavClass}>
              Accueil
            </NavLink>

            <NavLink to="/salles" className={desktopNavClass}>
              <Building2 size={14} aria-hidden="true" />
              Salles
            </NavLink>

            {isAdmin && (
              <NavLink to="/administration" className={desktopNavClass}>
                <ShieldCheck size={14} aria-hidden="true" />
                Administration
              </NavLink>
            )}

            {!isAdmin && isGestionnaire && (
              <NavLink to="/gestion" className={desktopNavClass}>
                <LayoutDashboard size={14} aria-hidden="true" />
                Gestion
              </NavLink>
            )}

            {isAuthenticated && (
              <NavLink to="/mon-espace" className={desktopNavClass}>
                <UserRound size={14} aria-hidden="true" />
                Mon espace
              </NavLink>
            )}
          </nav>

          {isAuthenticated ? (
            <div className="ml-auto hidden items-center gap-3 md:flex">
              <span className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="flex size-7 items-center justify-center rounded-full bg-forest text-[0.6875rem] font-bold text-white"
                >
                  {initial}
                </span>
                <span className="text-sm text-coal">{user?.prenom}</span>
                <span className="rounded-full border border-warm-line px-2 py-0.5 text-[0.6875rem] font-medium text-warm-muted">
                  {roleLabel}
                </span>
              </span>
              <button
                type="button"
                onClick={handleLogout}
                title="Se déconnecter"
                className="inline-flex h-9 items-center gap-2 rounded-full border border-warm-line bg-transparent px-3.5 text-sm text-warm-muted transition duration-200 hover:border-forest/40 hover:text-coal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta focus-visible:ring-offset-2 focus-visible:ring-offset-ivory"
              >
                <LogOut size={15} aria-hidden="true" />
                <span className="hidden lg:inline">Déconnexion</span>
              </button>
            </div>
          ) : (
            <div className="ml-auto hidden items-center gap-3 md:flex">
              <NavLink
                to="/login"
                className={`${LINK_BASE} px-2 py-2 text-warm-muted hover:text-coal`}
              >
                <LogIn size={15} aria-hidden="true" />
                Connexion
              </NavLink>
              <NavLink
                to="/register"
                className={`${LINK_BASE} h-9 rounded-full bg-forest px-4 font-medium text-white hover:bg-forest-deep focus-visible:ring-offset-2`}
              >
                <UserPlus size={15} aria-hidden="true" />
                Inscription
              </NavLink>
            </div>
          )}

          <button
            type="button"
            onClick={toggleMobileMenu}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            aria-label={mobileOpen ? "Fermer le menu" : "Ouvrir le menu"}
            className="ml-auto inline-flex size-10 items-center justify-center rounded-full border border-warm-line text-coal transition duration-200 hover:border-forest/40 md:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta focus-visible:ring-offset-2 focus-visible:ring-offset-ivory"
          >
            {mobileOpen ? (
              <X size={19} aria-hidden="true" />
            ) : (
              <Menu size={19} aria-hidden="true" />
            )}
          </button>
        </div>

        {mobileOpen && (
          <nav
            id="mobile-navigation"
            aria-label="Navigation mobile"
            className="absolute inset-x-0 top-full border-b border-warm-line bg-ivory px-5 pb-5 pt-3 md:hidden"
          >
            <div className="mx-auto flex max-w-[var(--dz-container)] flex-col gap-1">
              <NavLink
                to="/"
                end
                className={mobileNavClass}
                onClick={closeMobileMenu}
              >
                Accueil
              </NavLink>
              <NavLink
                to="/salles"
                className={mobileNavClass}
                onClick={closeMobileMenu}
              >
                <Building2 size={15} aria-hidden="true" />
                Salles
              </NavLink>
              {isAdmin && (
                <NavLink
                  to="/administration"
                  className={mobileNavClass}
                  onClick={closeMobileMenu}
                >
                  <ShieldCheck size={15} aria-hidden="true" />
                  Administration
                </NavLink>
              )}
              {!isAdmin && isGestionnaire && (
                <NavLink
                  to="/gestion"
                  className={mobileNavClass}
                  onClick={closeMobileMenu}
                >
                  <LayoutDashboard size={15} aria-hidden="true" />
                  Gestion
                </NavLink>
              )}
              {isAuthenticated && (
                <NavLink
                  to="/mon-espace"
                  className={mobileNavClass}
                  onClick={closeMobileMenu}
                >
                  <UserRound size={15} aria-hidden="true" />
                  Mon espace
                </NavLink>
              )}

              <div className="mt-3 border-t border-warm-line pt-4">
                {isAuthenticated ? (
                  <div className="space-y-3">
                    <p className="flex items-center gap-2 text-sm text-coal">
                      <span
                        aria-hidden="true"
                        className="flex size-7 items-center justify-center rounded-full bg-forest text-[0.6875rem] font-bold text-white"
                      >
                        {initial}
                      </span>
                      {user?.prenom}
                      <span className="rounded-full border border-warm-line px-2 py-0.5 text-[0.6875rem] font-medium text-warm-muted">
                        {roleLabel}
                      </span>
                    </p>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-full border border-warm-line text-sm text-warm-muted transition duration-200 hover:border-forest/40 hover:text-coal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta focus-visible:ring-offset-2 focus-visible:ring-offset-ivory"
                    >
                      <LogOut size={15} aria-hidden="true" />
                      Déconnexion
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    <NavLink
                      to="/login"
                      onClick={closeMobileMenu}
                      className={`${LINK_BASE} h-10 justify-center rounded-full border border-warm-line text-coal hover:border-forest/40`}
                    >
                      <LogIn size={15} aria-hidden="true" />
                      Connexion
                    </NavLink>
                    <NavLink
                      to="/register"
                      onClick={closeMobileMenu}
                      className={`${LINK_BASE} h-10 justify-center rounded-full bg-forest font-medium text-white hover:bg-forest-deep focus-visible:ring-offset-2`}
                    >
                      <UserPlus size={15} aria-hidden="true" />
                      Inscription
                    </NavLink>
                  </div>
                )}
              </div>
            </div>
          </nav>
        )}

        <ColdStartBanner />
      </header>

      <main className="mx-auto w-full max-w-[var(--dz-container)] flex-1 px-5 py-10">
        <Outlet />
      </main>

      <SiteFooter />
    </div>
  );
}

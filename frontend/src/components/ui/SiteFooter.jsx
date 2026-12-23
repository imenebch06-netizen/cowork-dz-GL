import { Link } from "react-router-dom";
import { useAuth } from "../../context/auth-context";
import ZelligePattern from "../home/ZelligePattern";

const LINK_CLASS =
  "text-sm text-warm-muted transition duration-200 ease-out hover:text-coal focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta focus-visible:ring-offset-2 focus-visible:ring-offset-ivory";

export default function SiteFooter() {
  const { isAuthenticated, isGestionnaire, isAdmin } = useAuth();

  return (
    <footer className="relative overflow-hidden border-t border-warm-line bg-ivory">
      <ZelligePattern className="pointer-events-none absolute -bottom-16 -right-10 hidden h-48 w-72 text-forest/[0.05] lg:block" />

      <div className="relative mx-auto max-w-[var(--dz-container)] px-5 py-10">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div className="max-w-sm">
            <Link
              to="/"
              className="inline-flex items-center gap-2.5 rounded-sm font-editorial text-lg font-semibold tracking-tight text-coal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta focus-visible:ring-offset-4 focus-visible:ring-offset-ivory"
            >
              <span
                aria-hidden="true"
                className="flex size-8 items-end justify-center rounded-t-full rounded-b-md bg-forest pb-1.5 text-[0.625rem] font-sans font-bold tracking-wide text-white"
              >
                DZ
              </span>
              DZ‑Cowork
            </Link>
            <p className="mt-3 text-sm leading-relaxed text-warm-muted">
              Salles d&apos;étude et de travail à réserver partout en Algérie.
            </p>
          </div>

          <div className="flex flex-wrap gap-x-14 gap-y-6">
            <nav aria-label="Explorer">
              <h2 className="font-editorial text-sm font-semibold text-coal">
                Explorer
              </h2>
              <ul className="mt-3 space-y-2">
                <li>
                  <Link to="/" className={LINK_CLASS}>
                    Accueil
                  </Link>
                </li>
                <li>
                  <Link to="/salles" className={LINK_CLASS}>
                    Salles
                  </Link>
                </li>
                {isGestionnaire && (
                  <li>
                    <Link to="/gestion" className={LINK_CLASS}>
                      Gestion
                    </Link>
                  </li>
                )}
                {isAdmin && (
                  <li>
                    <Link to="/administration" className={LINK_CLASS}>
                      Administration
                    </Link>
                  </li>
                )}
              </ul>
            </nav>

            <nav aria-label="Compte">
              <h2 className="font-editorial text-sm font-semibold text-coal">
                Compte
              </h2>
              <ul className="mt-3 space-y-2">
                {isAuthenticated ? (
                  <li>
                    <Link to="/mon-espace" className={LINK_CLASS}>
                      Mon espace
                    </Link>
                  </li>
                ) : (
                  <>
                    <li>
                      <Link to="/login" className={LINK_CLASS}>
                        Connexion
                      </Link>
                    </li>
                    <li>
                      <Link to="/register" className={LINK_CLASS}>
                        Créer un compte
                      </Link>
                    </li>
                  </>
                )}
                <li>
                  <Link to="/devenir-gestionnaire" className={LINK_CLASS}>
                    Proposer une salle
                  </Link>
                </li>
              </ul>
            </nav>
          </div>
        </div>

        <div className="mt-9 flex flex-col gap-2 border-t border-warm-line pt-5 text-xs text-warm-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} DZ‑Cowork. Tous droits réservés.</p>
          <p>Fait en Algérie.</p>
        </div>
      </div>
    </footer>
  );
}

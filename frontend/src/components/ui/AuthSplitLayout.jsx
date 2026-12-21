import { Link } from "react-router-dom";

const DEFAULT_BULLETS = [
  "Catalogue de salles et disponibilités en temps réel",
  "Réservation en quelques clics, sans appel",
  "Espace dédié aux gestionnaires",
];

/**
 * Mise en page « split » des écrans d'authentification :
 * panneau éditorial à gauche (identité de marque), formulaire à droite.
 */
export default function AuthSplitLayout({
  eyebrow,
  title,
  subtitle,
  bullets = DEFAULT_BULLETS,
  children,
}) {
  return (
    <div className="grid min-h-[calc(100vh-8rem)] gap-8 lg:grid-cols-[1.05fr_1fr] lg:gap-16">
      {/* Panneau marque */}
      <section className="flex flex-col justify-between rounded-panel bg-ink px-7 py-9 text-white sm:px-10 sm:py-12">
        <Link
          to="/"
          className="flex items-center gap-2.5 font-display text-sm font-bold tracking-tight"
        >
          <span className="flex size-8 items-center justify-center rounded-control border border-white/25 text-[0.6875rem]">
            DZ
          </span>
          DZ‑Cowork
        </Link>

        <div className="py-10">
          <span className="block h-px w-14 bg-sand" aria-hidden="true" />
          <p className="mt-6 text-xs font-semibold uppercase tracking-[0.2em] text-sand">
            {eyebrow}
          </p>
          <h2 className="mt-3 max-w-md text-[1.75rem] font-bold leading-[1.15] text-white sm:text-[2.125rem]">
            {title}
          </h2>
          {subtitle && (
            <p className="mt-4 max-w-md text-sm leading-relaxed text-white/70">
              {subtitle}
            </p>
          )}

          <ul className="mt-8 space-y-3">
            {bullets.map((bullet) => (
              <li
                key={bullet}
                className="flex items-start gap-3 text-sm text-white/80"
              >
                <span
                  className="mt-1.5 size-1.5 shrink-0 rounded-full bg-sand"
                  aria-hidden="true"
                />
                {bullet}
              </li>
            ))}
          </ul>
        </div>

        <p className="text-xs text-white/50">
          © {new Date().getFullYear()} DZ‑Cowork — Fait en Algérie
        </p>
      </section>

      {/* Formulaire */}
      <section className="flex flex-col justify-center">
        <div className="mx-auto w-full max-w-md">{children}</div>
      </section>
    </div>
  );
}

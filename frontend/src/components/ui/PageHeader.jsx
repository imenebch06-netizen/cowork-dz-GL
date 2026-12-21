/**
 * En-tête de page éditorial : sur-titre, titre, description, actions.
 * `breadcrumbs` optionnel (nœuds React), `back` pour un lien retour.
 */
export default function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  breadcrumbs,
  className = "",
}) {
  return (
    <header className={`mb-8 ${className}`}>
      {breadcrumbs && (
        <nav
          aria-label="Fil d'Ariane"
          className="mb-3 flex flex-wrap items-center gap-2 text-xs text-muted"
        >
          {breadcrumbs}
        </nav>
      )}

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          {eyebrow && (
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-sand-deep">
              {eyebrow}
            </p>
          )}
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            {title}
          </h1>
          {description && (
            <p className="mt-2 text-sm leading-relaxed text-muted sm:text-[0.9375rem]">
              {description}
            </p>
          )}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </header>
  );
}

import Card from "../ui/Card";

/** Squelette de la grille catalogue pendant le chargement. */
export function SallesGridSkeleton({ count = 6, showHeader = true }) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Chargement des salles…"
      className="animate-pulse"
    >
      <span className="sr-only">Chargement des salles…</span>

      {showHeader && (
        <div className="mb-8 space-y-3">
          <div className="h-3 w-24 rounded-full bg-sand-soft" />
          <div className="h-8 w-64 rounded-control bg-sand-soft" />
          <div className="h-4 w-full max-w-lg rounded-full bg-sand-soft" />
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: count }, (_, index) => (
          <Card key={index} padded={false} className="overflow-hidden">
            <div className="h-40 bg-sand-soft" />
            <div className="space-y-3 p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="h-5 w-2/3 rounded bg-sand-soft" />
                <div className="h-5 w-16 rounded bg-sand-soft" />
              </div>
              <div className="h-3 w-full rounded bg-sand-soft" />
              <div className="h-3 w-4/5 rounded bg-sand-soft" />
              <div className="flex gap-3 pt-1">
                <div className="h-3 w-20 rounded bg-sand-soft" />
                <div className="h-3 w-24 rounded bg-sand-soft" />
              </div>
              <div className="flex gap-1.5 pt-1">
                <div className="h-5 w-16 rounded-full bg-sand-soft" />
                <div className="h-5 w-14 rounded-full bg-sand-soft" />
                <div className="h-5 w-12 rounded-full bg-sand-soft" />
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

/** Squelette de la page détail pendant le chargement. */
export function SalleDetailSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Chargement de la salle…"
      className="animate-pulse"
    >
      <span className="sr-only">Chargement de la salle…</span>

      <div className="mb-4 h-3 w-32 rounded-full bg-sand-soft" />
      <div className="mb-2 h-3 w-24 rounded-full bg-sand-soft" />
      <div className="mb-3 h-9 w-72 max-w-full rounded-control bg-sand-soft" />
      <div className="mb-8 h-4 w-full max-w-md rounded-full bg-sand-soft" />

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          <div className="rounded-panel border border-line bg-surface p-3">
            <div className="aspect-[16/10] rounded-card bg-sand-soft" />
            <div className="mt-3 flex gap-2">
              <div className="size-16 rounded-control bg-sand-soft" />
              <div className="size-16 rounded-control bg-sand-soft" />
              <div className="size-16 rounded-control bg-sand-soft" />
            </div>
          </div>
          <Card className="space-y-3">
            <div className="h-5 w-40 rounded bg-sand-soft" />
            <div className="h-3 w-full rounded bg-sand-soft" />
            <div className="h-3 w-11/12 rounded bg-sand-soft" />
            <div className="h-3 w-3/4 rounded bg-sand-soft" />
          </Card>
        </div>

        <Card className="space-y-4">
          <div className="h-5 w-36 rounded bg-sand-soft" />
          <div className="h-9 w-28 rounded bg-sand-soft" />
          <div className="h-3 w-full rounded bg-sand-soft" />
          <div className="h-3 w-5/6 rounded bg-sand-soft" />
          <div className="h-20 rounded-control bg-sand-soft" />
        </Card>
      </div>
    </div>
  );
}

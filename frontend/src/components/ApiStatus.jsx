import { useEffect, useState } from "react";
import { checkHealth } from "../api/health";

const RETRY_DELAYS_MS = [2000, 5000, 10000];

/**
 * Signale un démarrage lent de l'API (cold start Render) et réessaie
 * automatiquement quelques fois avant de proposer un essai manuel.
 */
export default function ApiStatus() {
  const [status, setStatus] = useState("checking");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let timer = null;

    checkHealth()
      .then(() => {
        if (!cancelled) setStatus("online");
      })
      .catch(() => {
        if (cancelled) return;
        setStatus("offline");
        if (attempt < RETRY_DELAYS_MS.length) {
          timer = setTimeout(
            () => setAttempt((current) => current + 1),
            RETRY_DELAYS_MS[attempt]
          );
        }
      });

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [attempt]);

  if (status === "online") return null;

  if (status === "checking") {
    return (
      <p className="bg-slate-100 px-4 py-2 text-center text-sm text-slate-600">
        Vérification de l'API…
      </p>
    );
  }

  const willRetry = attempt < RETRY_DELAYS_MS.length;

  return (
    <div
      className="flex flex-wrap items-center justify-center gap-3 bg-amber-100 px-4 py-2 text-center text-sm text-amber-900"
      role="alert"
    >
      <span>
        L'API est lente à démarrer (démarrage à froid de Render). Vos requêtes
        peuvent prendre quelques secondes.
      </span>
      {willRetry ? (
        <span className="font-medium">Nouvel essai automatique en course…</span>
      ) : (
        <button
          type="button"
          className="rounded border border-amber-700 px-2 py-0.5 font-medium hover:bg-amber-200"
          onClick={() => {
            setStatus("checking");
            setAttempt(0);
          }}
        >
          Réessayer
        </button>
      )}
    </div>
  );
}

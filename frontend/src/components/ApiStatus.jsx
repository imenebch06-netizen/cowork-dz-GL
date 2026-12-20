import { useEffect, useState } from "react";
import { RefreshCw, WifiOff } from "lucide-react";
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
      <p className="bg-slate-50/80 px-4 py-2 text-center text-xs font-medium text-slate-500">
        Vérification de l'API…
      </p>
    );
  }

  const willRetry = attempt < RETRY_DELAYS_MS.length;

  return (
    <div
      className="alert alert-warning mx-auto my-2 max-w-5xl items-center"
      role="alert"
    >
      <WifiOff size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
      <span className="flex-1">
        L'API est lente à démarrer (démarrage à froid de Render) : vos requêtes
        peuvent prendre quelques secondes.
      </span>
      {willRetry ? (
        <span className="badge badge-warning">Nouvel essai en cours…</span>
      ) : (
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => {
            setStatus("checking");
            setAttempt(0);
          }}
        >
          <RefreshCw size={15} aria-hidden="true" />
          Réessayer
        </button>
      )}
    </div>
  );
}

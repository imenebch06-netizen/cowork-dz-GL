import { RefreshCw, WifiOff } from "lucide-react";
import { useEffect, useState } from "react";
import { checkHealth } from "../../api/health";
import { subscribe } from "../../api/events";

const RETRY_DELAYS_MS = [2000, 5000, 10000];

/**
 * Signale un réveil de l'API (cold start Render) : s'affiche dès qu'une
 * requête échoue (réseau, timeout, 503), réessaie automatiquement puis
 * propose un essai manuel. Disparaît dès que /api/health/ répond.
 */
export default function ColdStartBanner() {
  const [visible, setVisible] = useState(false);
  const [retries, setRetries] = useState(0);

  useEffect(
    () =>
      subscribe((event) => {
        if (event.type === "api-unavailable") setVisible(true);
        if (event.type === "api-ok") {
          setVisible(false);
          setRetries(0);
        }
      }),
    []
  );

  useEffect(() => {
    checkHealth().catch(() => {});
  }, []);

  // Sonde /health en continu tant que l'API est indisponible : délais
  // serrés puis ralentis (10 s), sans jamais abandonner.
  useEffect(() => {
    if (!visible) return undefined;

    let cancelled = false;
    const delay =
      RETRY_DELAYS_MS[Math.min(retries, RETRY_DELAYS_MS.length - 1)];

    const timer = setTimeout(() => {
      checkHealth()
        .catch(() => {})
        .finally(() => {
          if (!cancelled) setRetries((current) => current + 1);
        });
    }, delay);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [visible, retries]);

  if (!visible) return null;

  return (
    <div
      role="alert"
      className="border-b border-warning/30 bg-warning-soft px-4 py-2.5 text-sm text-warning"
    >
      <div className="mx-auto flex max-w-[var(--dz-container)] flex-wrap items-center justify-center gap-x-3 gap-y-1.5">
        <WifiOff size={15} className="shrink-0" aria-hidden="true" />
        <span className="font-medium">
          L'API se réveille (démarrage à froid de Render) : certaines opérations
          peuvent prendre quelques secondes.
        </span>
        <span className="text-xs opacity-80">Prochain essai automatique…</span>
        <button
          type="button"
          onClick={() => {
            setRetries(0);
            checkHealth().catch(() => {});
          }}
          className="inline-flex items-center gap-1.5 rounded-full border border-warning/40 px-3 py-1 text-xs font-semibold transition hover:bg-warning/10"
        >
          <RefreshCw size={13} aria-hidden="true" />
          Réessayer maintenant
        </button>
      </div>
    </div>
  );
}

/** Petit bus d'événements API (cold start, session expirée…).
 *  Écouter : `subscribe(({ type }) => …)` → unsubscribe automatique. */

const listeners = new Set();

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function emit(event) {
  listeners.forEach((listener) => listener(event));
}

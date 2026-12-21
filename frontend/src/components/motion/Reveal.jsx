import { useEffect, useRef, useState } from "react";

const OFFSETS = {
  up: "translateY(36px)",
  down: "translateY(-36px)",
  left: "translateX(-56px)",
  right: "translateX(56px)",
  zoom: "scale(0.96)",
  none: "none",
};

function prefersReducedMotion() {
  return (
    typeof window === "undefined" ||
    typeof window.matchMedia !== "function" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/* ── Filet de sécurité anti « scroll trop rapide » ─────────────────────
   Un seul couple d'écouteurs partagé pour tous les blocs encore masqués :
   un bloc est révélé dès qu'il est entré dans l'écran OU qu'il l'a déjà
   dépassé. Contrairement à un IntersectionObserver isolé, les sauts
   violents, les ancres et la position de scroll restaurée au chargement
   ne laissent donc aucun bloc bloqué à opacity 0. */
const pending = new Map(); // nœud → fonction de révélation
let listening = false;

function sweep() {
  const limit = (window.innerHeight || 0) * 0.98;

  for (const [node, show] of Array.from(pending)) {
    if (node.getBoundingClientRect().top < limit) {
      pending.delete(node);
      show();
    }
  }

  if (pending.size === 0) stopListening();
}

function startListening() {
  if (listening) return;
  listening = true;
  window.addEventListener("scroll", sweep, { passive: true });
  window.addEventListener("resize", sweep);
}

function stopListening() {
  listening = false;
  window.removeEventListener("scroll", sweep);
  window.removeEventListener("resize", sweep);
}

/**
 * Apparition au scroll : l'élément glisse depuis `from` tout en se
 * dévoilant, dès qu'il entre dans le viewport (une seule fois).
 *
 * - `delay` sert à décaler les cartes d'une même rangée (effet cascade) ;
 * - `prefers-reduced-motion: reduce` désactive l'effet dès le rendu.
 *
 * <Reveal from="left" delay={120}><img … /></Reveal>
 */
export default function Reveal({
  children,
  as: Tag = "div",
  from = "up",
  delay = 0,
  duration = 700,
  className = "",
  ...rest
}) {
  const ref = useRef(null);
  const [shown, setShown] = useState(prefersReducedMotion);

  useEffect(() => {
    const node = ref.current;
    if (!node || shown) return undefined;

    pending.set(node, () => setShown(true));
    startListening();
    // Révèle immédiatement ce qui est déjà à l'écran (ou au-dessus,
    // par exemple après une position de scroll restaurée).
    sweep();

    return () => {
      pending.delete(node);
      if (pending.size === 0) stopListening();
    };
  }, [shown]);

  return (
    <Tag
      ref={ref}
      className={`transition-[opacity,transform] ${className}`}
      style={{
        opacity: shown ? 1 : 0,
        transform: shown ? "none" : (offsets[from] ?? offsets("up")),
        transitionDuration: `${duration}ms`,
        transitionDelay: `${delay}ms`,
        transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)",
        willChange: "opacity, transform",
      }}
      {...rest}
    >
      {children}
    </Tag>
  );
}

function offsets(key) {
  return OFFSETS[key];
}

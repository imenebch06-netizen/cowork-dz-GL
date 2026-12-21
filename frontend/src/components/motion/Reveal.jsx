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
    typeof IntersectionObserver === "undefined" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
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

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setShown(true);
        });
      },
      // Déclenche légèrement avant l'entrée dans l'écran, et sur une zone
      // agrandie pour résister aux scrolls très rapides.
      { threshold: 0, rootMargin: "0px 0px 20% 0px" }
    );

    observer.observe(node);
    return () => observer.disconnect();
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

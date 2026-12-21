import { useEffect, useRef } from "react";

/**
 * Léger flottement verticalement lié au scroll : l'élément remonte
 * (ou descend) plus vite que la page, ce qui donne l'impression qu'il
 * « flotte ». À imbriquer DANS un <Reveal> (jamais sur le même nœud),
 * sinon les deux animations se disputent la propriété `transform`.
 *
 * <Reveal from="left">
 *   <Parallax strength={28}><img … /></Parallax>
 * </Reveal>
 */
export default function Parallax({
  children,
  strength = 24,
  className = "",
  as: Tag = "div",
}) {
  const ref = useRef(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;

    const reduced =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return undefined;

    let frame = 0;

    const update = () => {
      frame = 0;
      const rect = node.getBoundingClientRect();
      const viewport = window.innerHeight || 1;
      const progress = (viewport - rect.top) / (viewport + rect.height);
      const clamped = Math.min(1, Math.max(0, progress));
      const offset = (0.5 - clamped) * 2 * strength;
      node.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
    };

    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [strength]);

  return (
    <Tag
      ref={ref}
      className={className}
      style={{ willChange: "transform", transform: "translate3d(0, 0, 0)" }}
    >
      {children}
    </Tag>
  );
}

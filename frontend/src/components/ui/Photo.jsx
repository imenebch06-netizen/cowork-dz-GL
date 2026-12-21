import { Image as ImageIcon } from "lucide-react";
import { useState } from "react";

/**
 * Photo avec repli décoratif : si le fichier est absent (`/img/…`),
 * on affiche un motif sable au lieu d'une image cassée.
 *
 * <Photo src="/img/hero-left.jpg" alt="…" className="aspect-[3/4]" />
 */
export default function Photo({
  src,
  alt,
  className = "",
  imgClassName = "",
  label = "Photo",
  priority = false,
}) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={`relative isolate overflow-hidden bg-sand-soft ${className}`}
    >
      {failed ? (
        <div
          role="img"
          aria-label={alt}
          className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-sand-deep"
          style={{
            backgroundImage:
              "repeating-linear-gradient(135deg, rgba(255,255,255,0.45) 0 14px, transparent 14px 28px)",
          }}
        >
          <ImageIcon size={22} aria-hidden="true" />
          <span className="text-[0.6875rem] font-semibold uppercase tracking-[0.18em]">
            {label}
          </span>
        </div>
      ) : (
        <img
          src={src}
          alt={alt}
          loading={priority ? "eager" : "lazy"}
          onError={() => setFailed(true)}
          className={`h-full w-full object-cover ${imgClassName}`}
        />
      )}
    </div>
  );
}

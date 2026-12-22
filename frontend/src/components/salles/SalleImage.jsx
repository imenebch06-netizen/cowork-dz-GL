import { Building2 } from "lucide-react";
import Photo from "../ui/Photo";

/** Photo de salle avec repli sable si l'URL externe est absente ou cassée. */
export default function SalleImage({
  src,
  alt,
  label = "Salle",
  className = "",
  imgClassName = "",
  priority = false,
}) {
  if (!src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`relative isolate flex flex-col items-center justify-center gap-2 overflow-hidden bg-sand-soft text-sand-deep ${className}`}
      >
        <span
          className="absolute -right-8 -top-8 size-28 rounded-full bg-sand/20"
          aria-hidden="true"
        />
        <Building2 size={30} aria-hidden="true" />
        <span className="text-[0.6875rem] font-semibold uppercase tracking-[0.18em]">
          {label}
        </span>
      </div>
    );
  }

  return (
    <Photo
      key={src}
      src={src}
      alt={alt}
      label={label}
      className={className}
      imgClassName={imgClassName}
      priority={priority}
    />
  );
}

import { Building2, MapPin, Users } from "lucide-react";
import { useState } from "react";
import Badge from "./Badge";
import Card from "./Card";

/**
 * Carte de salle — destinée aux pages US-07 / US-08 / US-10 (membre A).
 * Props volontairement minimales : `room` + slot `children` pour l'action.
 *
 * room : { id, nom, description, capacite, equipements: [], ville, tarif }
 */
export default function RoomCard({
  room,
  children,
  footer,
  className = "",
  ...props
}) {
  const equipements = room?.equipements ?? [];
  const [failedSrc, setFailedSrc] = useState(null);

  const imageSrc = failedSrc === room?.image ? null : room?.image;

  return (
    <Card
      padded={false}
      interactive
      className={`overflow-hidden ${className}`}
      {...props}
    >
      <div className="relative flex h-40 items-center justify-center bg-sand-soft">
        {imageSrc ? (
          <img
            src={imageSrc}
            alt={room.nom ?? "Salle"}
            onError={() => setFailedSrc(room.image)}
            className="h-full w-full object-cover"
          />
        ) : (
          <>
            <Building2 size={30} className="text-sand" aria-hidden="true" />
            <span
              className="absolute -right-8 -top-8 size-28 rounded-full bg-sand/20"
              aria-hidden="true"
            />
          </>
        )}
        {room?.statut && (
          <span className="absolute left-3 top-3">
            <Badge variant={room.statut === "ouverte" ? "success" : "neutral"}>
              {room.statut === "ouverte" ? "Disponible" : "Indisponible"}
            </Badge>
          </span>
        )}
      </div>

      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-display text-base font-semibold text-ink">
            {room?.nom ?? "Salle"}
          </h3>
          {room?.tarif != null && (
            <span className="shrink-0 text-sm font-semibold text-ink">
              {room.tarif}
              <span className="text-xs font-normal text-muted"> / h</span>
            </span>
          )}
        </div>

        {room?.description && (
          <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted">
            {room.description}
          </p>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted">
          {room?.capacite != null && (
            <span className="inline-flex items-center gap-1.5">
              <Users size={13} aria-hidden="true" />
              {room.capacite} places
            </span>
          )}
          {room?.ville && (
            <span className="inline-flex items-center gap-1.5">
              <MapPin size={13} aria-hidden="true" />
              {room.ville}
            </span>
          )}
        </div>

        {equipements.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {equipements.slice(0, 4).map((equipement) => (
              <li key={equipement}>
                <Badge variant="neutral" className="capitalize">
                  {equipement}
                </Badge>
              </li>
            ))}
            {equipements.length > 4 && (
              <li>
                <Badge variant="neutral">+{equipements.length - 4}</Badge>
              </li>
            )}
          </ul>
        )}

        {(children || footer) && (
          <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-4">
            {children ?? footer}
          </div>
        )}
      </div>
    </Card>
  );
}

import { ArrowRight, MapPin, Users } from "lucide-react";
import { Link } from "react-router-dom";
import Reveal from "../motion/Reveal";
import Photo from "../ui/Photo";
import { EditorialButtonLink } from "./EditorialButton";

export default function SpacesPreview({ rooms = [], isDemo = false }) {
  const preview = rooms.slice(0, 4);
  if (preview.length === 0) return null;

  return (
    <section aria-labelledby="spaces-preview-title" className="pb-2 sm:pb-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.2em] text-forest">
            Espaces
          </p>
          <h2
            id="spaces-preview-title"
            className="mt-3 font-editorial text-3xl font-semibold tracking-tight text-coal sm:text-4xl"
          >
            Aperçu des salles
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-warm-muted sm:text-base">
            Des espaces pensés pour réviser, travailler et se retrouver.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isDemo && (
            <span className="rounded-full border border-terracotta/30 bg-terracotta-soft px-2.5 py-1 text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-coal">
              Aperçu
            </span>
          )}
          <EditorialButtonLink to="/salles" variant="secondary" size="sm">
            Tout le catalogue
            <ArrowRight size={14} aria-hidden="true" />
          </EditorialButtonLink>
        </div>
      </div>

      <div className="mt-8 grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
        {preview.map((room, index) => {
          const to = room.__demo ? "/salles" : `/salles/${room.id}`;
          const equipements = room.equipements ?? [];

          return (
            <Reveal
              key={room.id ?? room.nom}
              from="up"
              delay={index * 80}
              duration={520}
              className="h-full"
            >
              <article className="group flex h-full flex-col">
                <Link
                  to={to}
                  aria-label={`Découvrir ${room.nom}`}
                  className="block rounded-t-[999px] rounded-b-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta focus-visible:ring-offset-4 focus-visible:ring-offset-ivory"
                >
                  <div className="rounded-t-[999px] rounded-b-2xl border border-warm-line bg-[#fbf8f2] p-1.5 transition duration-200 ease-out group-hover:border-forest/40">
                    <Photo
                      src={room.image}
                      alt={`Salle ${room.nom}`}
                      label={room.nom}
                      priority={index === 0}
                      className="aspect-[4/5] w-full rounded-t-[999px] rounded-b-xl bg-parchment"
                      imgClassName="transition duration-300 ease-out group-hover:scale-[1.03]"
                    />
                  </div>
                </Link>

                <div className="mt-4 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-editorial text-xl font-semibold leading-tight text-coal transition duration-200 group-hover:text-forest">
                      <Link
                        to={to}
                        className="rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta focus-visible:ring-offset-2 focus-visible:ring-offset-ivory"
                      >
                        {room.nom}
                      </Link>
                    </h3>
                    {room.ville && (
                      <p className="mt-1.5 flex items-center gap-1.5 text-xs text-warm-muted">
                        <MapPin size={13} aria-hidden="true" />
                        {room.ville}
                      </p>
                    )}
                  </div>

                  {room.capacite != null && (
                    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-warm-line bg-ivory px-2.5 py-1 text-[0.6875rem] font-medium text-warm-muted">
                      <Users size={12} aria-hidden="true" />
                      {room.capacite} places
                    </span>
                  )}
                </div>

                {equipements.length > 0 && (
                  <ul className="mt-3 flex flex-wrap gap-1.5">
                    {equipements.slice(0, 3).map((equipement) => (
                      <li
                        key={equipement}
                        className="rounded-full border border-warm-line/80 px-2.5 py-1 text-[0.6875rem] text-warm-muted"
                      >
                        {equipement}
                      </li>
                    ))}
                    {equipements.length > 3 && (
                      <li className="rounded-full border border-warm-line/80 px-2.5 py-1 text-[0.6875rem] text-warm-muted">
                        +{equipements.length - 3}
                      </li>
                    )}
                  </ul>
                )}

                <Link
                  to={to}
                  className="mt-auto inline-flex items-center gap-1.5 rounded-sm pt-5 text-sm font-medium text-forest transition duration-200 hover:text-coal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta focus-visible:ring-offset-2 focus-visible:ring-offset-ivory"
                >
                  {room.__demo ? "Voir le catalogue" : "Voir la salle"}
                  <ArrowRight
                    size={14}
                    aria-hidden="true"
                    className="transition duration-200 group-hover:translate-x-0.5"
                  />
                </Link>
              </article>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}

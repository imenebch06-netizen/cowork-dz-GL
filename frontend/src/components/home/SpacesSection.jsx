import { Users } from "lucide-react";
import Parallax from "../motion/Parallax";
import Reveal from "../motion/Reveal";
import PageHeader from "../ui/PageHeader";
import Photo from "../ui/Photo";

const SPACES = [
  {
    image: "/img/space-etude.jpg",
    alt: "Poste d'étude calme près d'une fenêtre et d'une plante verte",
    name: "Salle d'étude",
    capacity: "2 – 6 places",
    price: "400 DA / h",
    tags: ["Calme absolu", "Prises individuelles"],
  },
  {
    image: "/img/space-reunion.jpg",
    alt: "Salle de réunion avec grand table et sièges",
    name: "Salle de réunion",
    capacity: "4 – 10 places",
    price: "900 DA / h",
    tags: ["Écran & tableau", "Wi‑Fi fibre"],
  },
  {
    image: "/img/space-atelier.jpg",
    alt: "Groupe travaillant autour d'une grande table en bois",
    name: "Atelier collaboratif",
    capacity: "6 – 12 places",
    price: "1 200 DA / h",
    tags: ["Mobilier modulable", "Grand tableau"],
  },
  {
    image: "/img/space-lounge.jpg",
    alt: "Coin détente avec fauteuils clairs et lumière naturelle",
    name: "Coin détente",
    capacity: "Accès libre",
    price: "Inclus",
    tags: ["Pause café", "Ambiance feutrée"],
  },
];

/** Galerie « nos espaces » : les cartes arrivent en cascade et flottent. */
export default function SpacesSection() {
  return (
    <section>
      <PageHeader
        eyebrow="Nos espaces"
        title="Quatre ambiances, une seule réservation"
        description="Du coin silencieux à la salle de réunion équipée : chaque espace indique sa capacité, ses équipements et son tarif horaire."
      />

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {SPACES.map((space, index) => (
          <Reveal
            key={space.name}
            from={index % 2 === 0 ? "up" : "zoom"}
            delay={index * 120}
            duration={800}
          >
            <Parallax strength={index % 2 === 0 ? 14 : -14}>
              <article className="group h-full overflow-hidden rounded-panel border border-line bg-surface shadow-card transition-shadow duration-300 hover:shadow-raised">
                <div className="relative">
                  <Photo
                    src={space.image}
                    alt={space.alt}
                    label={space.name}
                    className="aspect-[4/3]"
                    imgClassName="transition-transform duration-700 group-hover:scale-[1.06]"
                  />
                  <span className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full border border-line bg-surface/90 px-2.5 py-1 text-[0.6875rem] font-semibold text-ink backdrop-blur">
                    <Users
                      size={12}
                      className="text-sand-deep"
                      aria-hidden="true"
                    />
                    {space.capacity}
                  </span>
                </div>

                <div className="p-4">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-display text-base font-semibold text-ink">
                      {space.name}
                    </h3>
                    <p className="shrink-0 text-sm font-bold text-ink">
                      {space.price}
                    </p>
                  </div>
                  <ul className="mt-3 flex flex-wrap gap-1.5">
                    {space.tags.map((tag) => (
                      <li
                        key={tag}
                        className="rounded-full bg-sand-soft px-2.5 py-1 text-[0.6875rem] font-semibold text-ink"
                      >
                        {tag}
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            </Parallax>
          </Reveal>
        ))}
      </div>

      <p className="mt-5 text-xs text-subtle">
        Tarifs et capacités indicatifs (données de démonstration) — le catalogue
        complet arrive avec US‑07.
      </p>
    </section>
  );
}

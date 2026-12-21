import { ArrowRight, Check, Quote } from "lucide-react";
import Parallax from "../motion/Parallax";
import Reveal from "../motion/Reveal";
import PageHeader from "../ui/PageHeader";
import Photo from "../ui/Photo";

const PROBLEMS = [
  {
    image: "/img/problem-1.jpg",
    alt: "Espace de travail partagé bondé, toutes les tables occupées",
    label: "Espace bondé",
    problem:
      "Entre deux cours, les bibliothèques sont pleines, les cafés bruyants et les tables de la résidence déjà prises. Il reste le trottoir — ou rien.",
    solution:
      "Consultez les salles réellement libres autour de vous, à l'heure exacte où vous en avez besoin : capacité, équipements et créneau affichés avant de valider.",
    bullets: ["Disponibilités en temps réel", "Aucun déplacement à vide"],
    side: "left",
  },
  {
    image: "/img/problem-2.jpg",
    alt: "Réunion en cours dans une salle de réunion déjà réservée",
    label: "Salle occupée",
    problem:
      "Un projet d'équipe pour ce soir : les salles partent en quelques minutes et personne ne sait qui a réservé quoi, ni jusqu'à quelle heure.",
    solution:
      "Réservez un créneau confirmé en 30 secondes, sans appel ni message. Toute l'équipe retrouve la réservation dans « mes réservations ».",
    bullets: ["Confirmation immédiate", "Suivi visible par toute l'équipe"],
    side: "right",
  },
  {
    image: "/img/problem-3.jpg",
    alt: "Révisions sur un carnet posé sur une table encombrée",
    label: "Conditions précaires",
    problem:
      "Wifi capricieux, plus de prise, un coin de table encombré : deux heures de révision annoncées pour trois heures de travail effectif.",
    solution:
      "Les salles partenaires garantissent électricité, connexion et calme. Vous n'apportez que votre ordinateur — le reste est déjà en place.",
    bullets: ["Électricité et Wi‑Fi vérifiés", "Ambiance calme garantie"],
    side: "left",
  },
];

function ProblemBlock({ item, index }) {
  const imageLeft = item.side === "left";
  const orderImage = imageLeft
    ? "lg:order-1"
    : "lg:order-2 lg:[&>figure]:ml-auto";

  return (
    <article className="grid items-center gap-7 lg:grid-cols-2 lg:gap-12">
      {/* Photo */}
      <Reveal
        from={imageLeft ? "left" : "right"}
        duration={850}
        className={`relative ${orderImage}`}
      >
        <figure className="relative">
          <Parallax strength={index % 2 === 0 ? 26 : -26}>
            <Photo
              src={item.image}
              alt={item.alt}
              label={item.label}
              className="aspect-[16/11] rounded-panel border border-line shadow-raised"
            />
          </Parallax>

          <span className="absolute -top-3 left-4 flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-danger shadow-raised">
            Problème #{index + 1}
          </span>

          <figcaption className="absolute -bottom-4 right-4 flex items-center gap-2 rounded-card border border-line bg-ink px-4 py-2.5 text-xs font-semibold text-white shadow-float">
            <Quote size={14} className="text-sand" aria-hidden="true" />
            {item.label}
          </figcaption>
        </figure>
      </Reveal>

      {/* Texte */}
      <Reveal
        from={imageLeft ? "right" : "left"}
        delay={120}
        duration={850}
        className={imageLeft ? "lg:order-2" : "lg:order-1"}
      >
        <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-danger">
          Le problème
        </p>
        <h3 className="mt-3 font-display text-xl font-bold leading-snug text-ink sm:text-2xl">
          {item.problem}
        </h3>

        <div className="mt-6 rounded-panel border border-line bg-surface p-5 sm:p-6">
          <p className="flex items-center gap-2 text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-success">
            <Check size={14} aria-hidden="true" />
            La solution DZ‑Cowork
          </p>
          <p className="mt-3 text-sm leading-relaxed text-muted sm:text-[0.9375rem]">
            {item.solution}
          </p>
          <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink">
            {item.bullets.map((bullet) => (
              <li key={bullet} className="flex items-center gap-2">
                <span
                  className="size-1.5 rounded-full bg-sand-deep"
                  aria-hidden="true"
                />
                {bullet}
              </li>
            ))}
          </ul>
        </div>

        <p className="mt-5 flex items-center gap-1.5 text-sm font-semibold text-ink">
          Voir les salles disponibles
          <ArrowRight size={15} aria-hidden="true" />
        </p>
      </Reveal>
    </article>
  );
}

/** Trois blocs « problème → solution » avec photos descriptives. */
export default function ProblemsSection() {
  return (
    <section className="space-y-12 sm:space-y-16">
      <PageHeader
        eyebrow="Ce qu'on résout"
        title="Trois galères du quotidien étudiant"
        description="Chaque problème a une réponse concrète dans l'application — voici laquelle, et comment."
      />

      <div className="space-y-14 sm:space-y-20">
        {PROBLEMS.map((item, index) => (
          <ProblemBlock key={item.image} item={item} index={index} />
        ))}
      </div>
    </section>
  );
}
